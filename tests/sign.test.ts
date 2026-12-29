/**
 * Who gets a signed link from /api/sign. This runs the real route, permission
 * check, session check and signing code. Only the network is replaced: nothing
 * reaches Supabase or ImageKit, and every key and token is made up at random.
 */
import { createHmac, randomBytes, randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";

const browser = vi.hoisted(() => ({
  cookies: [] as { name: string; value: string }[],
}));
vi.mock("next/headers", () => ({
  cookies: async () => ({ getAll: () => browser.cookies, set: () => {} }),
}));

import { POST } from "@/app/api/sign/route";

const SUPABASE = "https://project.supabase.test";
const IMAGEKIT = "https://ik.imagekit.io/test-account/";
const privateKey = randomBytes(24).toString("hex");

const owner = randomUUID();
const member = randomUUID();

const makeVideo = (isPublished: boolean, isMembersOnly: boolean) => ({
  id: randomUUID(),
  creator_id: owner,
  title: "A video",
  description: "",
  ik_path: `/videos/${owner}/${randomUUID()}.mp4`,
  duration_seconds: 60 as number | null,
  thumb_offset_seconds: 12.5,
  is_published: isPublished,
  is_members_only: isMembersOnly,
  created_at: new Date().toISOString(),
  channel: { channel_name: "A channel" },
});
type Video = ReturnType<typeof makeVideo>;

const publicVideo = makeVideo(true, false);
const membersVideo = makeVideo(true, true);
const draft = makeVideo(false, false);
const membersDraft = makeVideo(false, true);
const longVideo = { ...makeVideo(true, false), duration_seconds: 1_000_000 };
const unknownLength = { ...makeVideo(true, false), duration_seconds: null };
const videos = [publicVideo, membersVideo, draft, membersDraft, longVideo, unknownLength];

/** Access token -> user id, for the sessions Supabase would accept. */
const sessions = new Map<string, string>();

function makeToken(userId: string) {
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const expires = Math.floor(Date.now() / 1000) + 3600;
  return [
    encode({ alg: "HS256", typ: "JWT" }),
    encode({ sub: userId, exp: expires, role: "authenticated" }),
    randomBytes(32).toString("base64url"),
  ].join(".");
}

function setSession(token: string, userId: string) {
  const session = {
    access_token: token,
    refresh_token: randomBytes(12).toString("hex"),
    token_type: "bearer",
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    user: { id: userId },
  };
  browser.cookies = [{ name: "sb-project-auth-token", value: JSON.stringify(session) }];
}

function signIn(userId: string) {
  const token = makeToken(userId);
  sessions.set(token, userId);
  setSession(token, userId);
}

/** Stands in for Supabase. It returns drafts to everyone, so the route's own checks are tested. */
async function fakeSupabase(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const request = new Request(input, init);
  const url = new URL(request.url);
  if (url.origin !== SUPABASE) throw new Error(`Unexpected request to ${url.origin}`);

  if (url.pathname === "/auth/v1/user") {
    const token = request.headers.get("authorization")?.replace("Bearer ", "") ?? "";
    const userId = sessions.get(token);
    return userId
      ? Response.json({ id: userId, aud: "authenticated", role: "authenticated" })
      : Response.json({ code: "bad_jwt", message: "invalid JWT" }, { status: 403 });
  }
  if (url.pathname === "/rest/v1/videos") {
    const id = url.searchParams.get("id")?.replace("eq.", "");
    return Response.json(videos.filter((video) => video.id === id));
  }
  return Response.json({ message: "not found" }, { status: 404 });
}

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", SUPABASE);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", randomBytes(16).toString("hex"));
  vi.stubEnv("NEXT_PUBLIC_IMAGEKIT_ID", "test-account");
  vi.stubEnv("IMAGEKIT_PRIVATE_KEY", privateKey);
  vi.stubGlobal("fetch", fakeSupabase);
  sessions.clear();
  browser.cookies = [];
});

const file = (video: Video) => IMAGEKIT + video.ik_path.slice(1);
const stream = (video: Video) => `${file(video)}/ik-master.m3u8?tr=sr-360_720`;
/** Everything the player needs for one video. */
const playerAddresses = (video: Video) => [
  stream(video),
  `${file(video)}/ik-master.m3u8/ik-seek-thumbnail-track.vtt?tr=sr-360_720`,
  `${file(video)}/ik-thumbnail.jpg?tr=so-${video.thumb_offset_seconds},w-640`,
];

async function ask(body: unknown) {
  const response = await POST(
    new Request("https://app.test/api/sign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
  return {
    status: response.status,
    text: await response.text(),
    headers: Object.fromEntries(response.headers),
  };
}
type Answer = Awaited<ReturnType<typeof ask>>;

function expectRefused(answer: Answer) {
  expect(answer.status).toBe(404);
  expect(answer.text).toBe("This video isn't available.");
}

/** Checks the signature as ImageKit would, and returns how long the link lasts. */
function expectSigned(answer: Answer, address: string): number {
  expect(answer.status).toBe(200);
  const [, signedAddress, expires, signature] =
    answer.text.match(/^(.+)&ik-t=(\d+)&ik-s=([0-9a-f]{40})$/) ?? [];
  expect(signedAddress).toBe(address);
  expect(signature).toBe(
    createHmac("sha1", privateKey)
      .update(address.slice(IMAGEKIT.length) + expires)
      .digest("hex"),
  );
  return Number(expires) - Math.floor(Date.now() / 1000);
}

describe("a members-only video, signed out", () => {
  it("never gets a link for anything the player uses", async () => {
    for (const url of playerAddresses(membersVideo)) {
      expectRefused(await ask({ videoId: membersVideo.id, url }));
    }
  });

  it("ignores what the browser claims", async () => {
    expectRefused(
      await ask({
        videoId: membersVideo.id,
        url: stream(membersVideo),
        userId: owner,
        signedIn: true,
        is_members_only: false,
      }),
    );
  });

  it("refuses a made-up session", async () => {
    setSession(makeToken(owner), owner);
    expectRefused(await ask({ videoId: membersVideo.id, url: stream(membersVideo) }));
  });

  it("can't be reached through a public video's id", async () => {
    for (const url of playerAddresses(membersVideo)) {
      expectRefused(await ask({ videoId: publicVideo.id, url }));
    }
  });

  it("works once signed in, so the refusals above mean something", async () => {
    signIn(member);
    for (const url of playerAddresses(membersVideo)) {
      expectSigned(await ask({ videoId: membersVideo.id, url }), url);
    }
  });
});

describe("drafts", () => {
  it("are signed only for their owner", async () => {
    for (const video of [draft, membersDraft]) {
      browser.cookies = [];
      expectRefused(await ask({ videoId: video.id, url: stream(video) }));
      signIn(member);
      expectRefused(await ask({ videoId: video.id, url: stream(video) }));
      signIn(owner);
      expectSigned(await ask({ videoId: video.id, url: stream(video) }), stream(video));
    }
  });

  it("get exactly the same refusal as a video that doesn't exist", async () => {
    const missing = await ask({ videoId: randomUUID(), url: stream(draft) });
    expectRefused(missing);
    expect(await ask({ videoId: draft.id, url: stream(draft) })).toEqual(missing);
    expect(await ask({ videoId: "not-an-id", url: stream(draft) })).toEqual(missing);
    expect(await ask({ videoId: membersVideo.id, url: stream(membersVideo) })).toEqual(missing);
  });
});

describe("addresses", () => {
  it("signs a public video for signed-out visitors", async () => {
    for (const url of playerAddresses(publicVideo)) {
      expectSigned(await ask({ videoId: publicVideo.id, url }), url);
    }
  });

  it("replaces an old signature, as the player's hover previews need", async () => {
    const [, track] = playerAddresses(publicVideo);
    const old = `${track}&ik-t=1&ik-s=${"0".repeat(40)}`;
    expectSigned(await ask({ videoId: publicVideo.id, url: old }), track);
  });

  it("refuses every other address, even for the owner", async () => {
    signIn(owner);
    const video = file(publicVideo);
    const refused = [
      video,
      `${video}?tr=orig-true`,
      `${video}?tr=sr-360_720`,
      `${video}/ik-master.m3u8`,
      `${video}/ik-master.m3u8?tr=sr-360_720_1080`,
      `${video}/ik-master.m3u8?tr=sr-360_720&tr=orig-true`,
      `${video}/ik-master.m3u8?tr=sr-360_720&x=1`,
      `${video}/ik-master.mpd?tr=sr-360_720`,
      `${video}/ik-master.m3u8/../?tr=sr-360_720`,
      `${video}/ik-genchapter.vtt`,
      `${video}/ik-seek-thumbnail-track.vtt`,
      `${video}/ik-thumbnail.jpg`,
      `${video}/ik-thumbnail.jpg?tr=so-3,w-640`,
      stream(publicVideo).replace("ik.imagekit.io", "example.com"),
      stream(publicVideo).replace("test-account", "other-account"),
      stream(membersVideo),
      "not a url",
      "",
    ];
    for (const url of refused) {
      expectRefused(await ask({ videoId: publicVideo.id, url }));
    }
  });

  it("refuses malformed requests", async () => {
    for (const body of ["", "null", "[]", "{", { videoId: publicVideo.id }, { url: 5 }]) {
      expectRefused(await ask(body));
    }
  });
});

describe("how long links last", () => {
  const lifetime = async (video: Video) =>
    expectSigned(await ask({ videoId: video.id, url: stream(video) }), stream(video));

  it("is the length plus 30 minutes, at most 6 hours, or 1 hour if unknown", async () => {
    // A second may pass between signing and checking.
    const near = (seconds: number) => [seconds - 2, seconds - 1, seconds];
    expect(near(60 + 30 * 60)).toContain(await lifetime(publicVideo));
    expect(near(6 * 60 * 60)).toContain(await lifetime(longVideo));
    expect(near(60 * 60)).toContain(await lifetime(unknownLength));
  });
});
