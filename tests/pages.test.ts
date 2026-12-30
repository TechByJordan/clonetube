/**
 * The watch page's title, and the sign-up notice. This runs the real pages and
 * permission check. Only the network is replaced: nothing reaches Supabase, and
 * every key and token is made up at random.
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
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("Not found");
  },
  redirect: (path: string) => {
    throw new Error(`Redirected to ${path}`);
  },
}));
// The player only runs in a browser, and isn't what is tested here.
vi.mock("@/components/player", () => ({ Player: () => null }));

import SignUpPage from "@/app/(auth)/sign-up/page";
import WatchPage, { generateMetadata } from "@/app/(viewer)/watch/[id]/page";

const SUPABASE = "https://project.supabase.test";
const owner = randomUUID();
const member = randomUUID();

const makeVideo = (title: string, isPublished: boolean, isMembersOnly = false) => ({
  id: randomUUID(),
  creator_id: owner,
  title,
  description: "",
  ik_path: `/videos/${owner}/${randomUUID()}.mp4`,
  duration_seconds: 60,
  thumb_offset_seconds: 0,
  is_published: isPublished,
  is_members_only: isMembersOnly,
  created_at: new Date().toISOString(),
  channel: { channel_name: "A channel" },
});
const published = makeVideo("Night ferry", true);
const membersOnly = makeVideo("Members ferry", true, true);
const draft = makeVideo("Secret draft", false);
const videos = [published, membersOnly, draft];

const sessions = new Map<string, string>();

function signIn(userId: string) {
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const expires = Math.floor(Date.now() / 1000) + 3600;
  const token = [
    encode({ alg: "HS256", typ: "JWT" }),
    encode({ sub: userId, exp: expires, role: "authenticated" }),
    randomBytes(32).toString("base64url"),
  ].join(".");
  sessions.set(token, userId);
  const session = {
    access_token: token,
    refresh_token: randomBytes(12).toString("hex"),
    token_type: "bearer",
    expires_in: 3600,
    expires_at: expires,
    user: { id: userId },
  };
  browser.cookies = [{ name: "sb-project-auth-token", value: JSON.stringify(session) }];
}

/** Stands in for Supabase. It returns drafts to everyone, so the site's own check is tested. */
async function fakeSupabase(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const request = new Request(input, init);
  const url = new URL(request.url);
  if (url.origin === SUPABASE && url.pathname === "/auth/v1/user") {
    const token = request.headers.get("authorization")?.replace("Bearer ", "") ?? "";
    const userId = sessions.get(token);
    return userId
      ? Response.json({ id: userId, aud: "authenticated", role: "authenticated" })
      : Response.json({ code: "bad_jwt", message: "invalid JWT" }, { status: 403 });
  }
  if (url.origin === SUPABASE && url.pathname === "/rest/v1/videos") {
    const id = url.searchParams.get("id")?.replace("eq.", "");
    return Response.json(videos.filter((video) => video.id === id));
  }
  throw new Error(`Unexpected request to ${url.host}${url.pathname}`);
}

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", SUPABASE);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", randomBytes(16).toString("hex"));
  vi.stubGlobal("fetch", fakeSupabase);
  sessions.clear();
  browser.cookies = [];
});

const props = (id: string) => ({ params: Promise.resolve({ id }) });
const titleOf = async (id: string) => (await generateMetadata(props(id))).title;

describe("the watch page's title", () => {
  it("is the video's title when it is published, members-only or not", async () => {
    expect(await titleOf(published.id)).toBe("Night ferry | CloneTube");
    expect(await titleOf(membersOnly.id)).toBe("Members ferry | CloneTube");
  });

  it("treats a hidden draft exactly like a video that doesn't exist", async () => {
    for (const visitor of [null, member]) {
      if (visitor) signIn(visitor);
      for (const id of [draft.id, randomUUID(), "not-an-id"]) {
        await expect(titleOf(id)).rejects.toThrow(/^Not found$/);
        await expect(WatchPage(props(id))).rejects.toThrow(/^Not found$/);
      }
    }
  });

  it("shows a draft's title to its owner", async () => {
    signIn(owner);
    expect(await titleOf(draft.id)).toBe("Secret draft | CloneTube");
  });
});

describe("the sign-up page", () => {
  const signUpPage = async (next?: string) =>
    renderToStaticMarkup(await SignUpPage({ searchParams: Promise.resolve({ next }) }));

  it("says sign-ups are off and links to sign in, with no form", async () => {
    const html = await signUpPage(`/watch/${published.id}`);
    expect(html).toContain("New sign-ups are turned off");
    expect(html).toContain(
      `href="/sign-in?next=${encodeURIComponent(`/watch/${published.id}`)}"`,
    );
    expect(html).not.toMatch(/<(form|input|button)/);
  });

  it("only links back to pages on this site", async () => {
    expect(await signUpPage("https://elsewhere.test/")).toContain('href="/sign-in?next=%2F"');
  });
});
