/**
 * What a watch-only account may do. This runs the site's real routes, actions
 * and session checks. Only the network is replaced: nothing reaches Supabase or
 * ImageKit, and every key and token is made up at random. The database's own
 * rules are not tested here.
 */
import { randomBytes, randomUUID } from "node:crypto";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const browser = vi.hoisted(() => ({
  cookies: [] as { name: string; value: string }[],
}));
vi.mock("next/headers", () => ({
  cookies: async () => ({ getAll: () => browser.cookies, set: () => {} }),
}));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`Redirected to ${path}`);
  },
}));

import SignInPage from "@/app/(auth)/sign-in/page";
import { POST as sign } from "@/app/api/sign/route";
import { POST as uploadAuth } from "@/app/api/upload-auth/route";
import { POST as finalize } from "@/app/api/videos/finalize/route";
import {
  deleteVideo,
  saveThumbnail,
  setMembersOnly,
  setPublished,
  updateDetails,
} from "@/lib/actions/videos";
import { requireCreatorId, WATCH_ONLY } from "@/lib/auth";
import { getOwnVideo, getOwnVideos } from "@/lib/studio-videos";

const SUPABASE = "https://project.supabase.test";
const FILE_ID = "0123456789abcdef01234567";

type User = { id: string; canCreate: boolean };
const creator: User = { id: randomUUID(), canCreate: true };
const viewer: User = { id: randomUUID(), canCreate: false };

let videos: ReturnType<typeof makeVideo>[] = [];
let sessions = new Map<string, User>();
/** Everything sent, apart from the sign-in and access checks: "METHOD host/path". */
let requests: string[] = [];
let accessCheckFails = false;

function makeVideo(owner: User, isMembersOnly = false) {
  return {
    id: randomUUID(),
    creator_id: owner.id,
    title: "A video",
    description: "",
    ik_file_id: FILE_ID,
    ik_path: `/videos/${owner.id}/${randomUUID()}.mp4`,
    duration_seconds: 60,
    thumb_offset_seconds: 0,
    is_published: true,
    is_members_only: isMembersOnly,
    created_at: new Date().toISOString(),
    channel: { channel_name: "A channel" },
  };
}

function signIn(user: User) {
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const expires = Math.floor(Date.now() / 1000) + 3600;
  const token = [
    encode({ alg: "HS256", typ: "JWT" }),
    encode({ sub: user.id, exp: expires, role: "authenticated" }),
    randomBytes(32).toString("base64url"),
  ].join(".");
  sessions.set(token, user);
  const session = {
    access_token: token,
    refresh_token: randomBytes(12).toString("hex"),
    token_type: "bearer",
    expires_in: 3600,
    expires_at: expires,
    user: { id: user.id },
  };
  browser.cookies = [{ name: "sb-project-auth-token", value: JSON.stringify(session) }];
}

/**
 * Stands in for Supabase and ImageKit. It lets every change through, so only
 * the site's own checks can refuse one.
 */
async function fakeNetwork(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const request = new Request(input, init);
  const url = new URL(request.url);
  const token = request.headers.get("authorization")?.replace("Bearer ", "") ?? "";
  const user = sessions.get(token);

  if (url.origin === SUPABASE && url.pathname === "/auth/v1/user") {
    return user
      ? Response.json({ id: user.id, aud: "authenticated", role: "authenticated" })
      : Response.json({ code: "bad_jwt", message: "invalid JWT" }, { status: 403 });
  }
  if (url.origin === SUPABASE && url.pathname === "/rest/v1/rpc/can_create") {
    return accessCheckFails
      ? Response.json({ code: "XX000", message: "failed" }, { status: 500 })
      : Response.json(user?.canCreate ?? false);
  }

  requests.push(`${request.method} ${url.host}${url.pathname}`);
  if (url.origin === SUPABASE && url.pathname === "/rest/v1/videos") {
    if (request.method === "POST") return Response.json({ id: randomUUID() }, { status: 201 });
    const id = url.searchParams.get("id")?.replace("eq.", "");
    return Response.json(id ? videos.filter((video) => video.id === id) : videos);
  }
  if (url.host === "api.imagekit.io") {
    if (request.method === "DELETE") return new Response(null, { status: 204 });
    return Response.json({
      fileId: FILE_ID,
      type: "file",
      filePath: videos[0].ik_path,
      isPrivateFile: true,
      mime: "video/mp4",
      duration: 60,
    });
  }
  throw new Error(`Unexpected request to ${url.host}${url.pathname}`);
}

beforeEach(() => {
  vi.unstubAllEnvs();
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", SUPABASE);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", randomBytes(16).toString("hex"));
  vi.stubEnv("NEXT_PUBLIC_IMAGEKIT_ID", "test-account");
  vi.stubEnv("NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY", randomBytes(16).toString("hex"));
  vi.stubEnv("IMAGEKIT_PRIVATE_KEY", randomBytes(24).toString("hex"));
  vi.stubGlobal("fetch", fakeNetwork);
  vi.spyOn(console, "error").mockImplementation(() => {});
  browser.cookies = [];
  sessions = new Map();
  requests = [];
  accessCheckFails = false;
});

const post = (body: object) =>
  new Request("https://app.test/", { method: "POST", body: JSON.stringify(body) });

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [name, value] of Object.entries(values)) data.set(name, value);
  return data;
}

/** Every way to change a video. Each returns the error shown, if any. */
const changes: Record<string, (videoId: string) => Promise<string | undefined>> = {
  upload: async () => (await (await uploadAuth(post({ fileName: "a.mp4" }))).json()).error,
  save: async () => (await (await finalize(post({ fileId: FILE_ID, title: "A" }))).json()).error,
  edit: async (id) =>
    (await updateDetails(id, {}, form({ title: "New", description: "" }))).error,
  publish: async (id) => (await setPublished(id, true)).error,
  unpublish: async (id) => (await setPublished(id, false)).error,
  "members-only": async (id) => (await setMembersOnly(id, true)).error,
  thumbnail: async (id) => (await saveThumbnail(id, 12)).error,
  delete: async (id) => {
    try {
      return (await deleteVideo(id)).error;
    } catch (error) {
      // The action goes back to the studio when it succeeds.
      if ((error as Error).message === "Redirected to /studio") return undefined;
      throw error;
    }
  },
};

describe.each(Object.entries(changes))("%s", (_name, change) => {
  it("is refused for a watch-only account, before anything is sent", async () => {
    // Its own video, so ownership can't be the reason for the refusal.
    videos = [makeVideo(viewer)];
    signIn(viewer);
    expect(await change(videos[0].id)).toBe(WATCH_ONLY);
    expect(requests).toEqual([]);
  });

  it("is refused when the access check fails", async () => {
    videos = [makeVideo(creator)];
    signIn(creator);
    accessCheckFails = true;
    expect(await change(videos[0].id)).toBe(WATCH_ONLY);
    expect(requests).toEqual([]);
  });

  it("is refused when signed out", async () => {
    videos = [makeVideo(creator)];
    expect(await change(videos[0].id)).toMatch(/sign(ed)? (in|out)/i);
    expect(requests).toEqual([]);
  });

  it("works for a creator, so the refusals above mean something", async () => {
    videos = [makeVideo(creator)];
    signIn(creator);
    expect(await change(videos[0].id)).toBeUndefined();
  });
});

it("answers a watch-only upload or save with 403", async () => {
  signIn(viewer);
  expect((await uploadAuth(post({ fileName: "a.mp4" }))).status).toBe(403);
  expect((await finalize(post({ fileId: FILE_ID, title: "A" }))).status).toBe(403);
});

describe("the studio", () => {
  it("sends watch-only accounts home and signed-out visitors to sign in", async () => {
    videos = [makeVideo(viewer)];
    for (const open of [requireCreatorId, getOwnVideos, () => getOwnVideo(videos[0].id)]) {
      signIn(viewer);
      await expect(open()).rejects.toThrow(/^Redirected to \/$/);
      browser.cookies = [];
      await expect(open()).rejects.toThrow("Redirected to /sign-in?next=/studio");
    }
    expect(requests).toEqual([]);
  });

  it("opens for a creator", async () => {
    signIn(creator);
    expect(await requireCreatorId()).toBe(creator.id);
  });
});

it("still lets a watch-only account play a members-only video", async () => {
  videos = [makeVideo(creator, true)];
  const url = `https://ik.imagekit.io/test-account${videos[0].ik_path}/ik-master.m3u8?tr=sr-360_720`;
  const ask = () => sign(post({ videoId: videos[0].id, url }));

  expect((await ask()).status).toBe(404);
  signIn(viewer);
  const answer = await ask();
  expect(answer.status).toBe(200);
  expect(await answer.text()).toContain("&ik-s=");
});

describe("the demo login on the sign-in page", () => {
  const email = "demo@example.test";
  const password = randomBytes(12).toString("hex");

  async function signInPage(settings: { email?: string; password?: string }) {
    vi.stubEnv("DEMO_EMAIL", settings.email);
    vi.stubEnv("DEMO_PASSWORD", settings.password);
    return renderToStaticMarkup(await SignInPage({ searchParams: Promise.resolve({}) }));
  }

  it("shows when both settings are filled in", async () => {
    const html = await signInPage({ email, password });
    expect(html).toContain(email);
    expect(html).toContain(password);
  });

  it("is hidden when either one is missing or empty", async () => {
    for (const settings of [{}, { email }, { password }, { email, password: "" }]) {
      const html = await signInPage(settings);
      expect(html).toContain("Sign in");
      expect(html).not.toContain("Demo login");
      expect(html).not.toContain(email);
      expect(html).not.toContain(password);
    }
  });
});
