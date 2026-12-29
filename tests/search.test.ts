/**
 * What a search asks the database for. The real search code runs. Only the
 * network is replaced, so nothing reaches Supabase.
 */
import { randomBytes } from "node:crypto";
import { beforeEach, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({
  cookies: async () => ({ getAll: () => [], set: () => {} }),
}));

import { searchPublishedVideos, searchWords } from "@/lib/public-videos";

let requests: URL[] = [];

beforeEach(() => {
  requests = [];
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://project.supabase.test");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", randomBytes(16).toString("hex"));
  vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    requests.push(new URL(new Request(input, init).url));
    return Response.json([]);
  });
});

async function titleFilters(query: string) {
  await searchPublishedVideos(searchWords(query));
  expect(requests).toHaveLength(1);
  return requests[0].searchParams.getAll("title");
}

it("only asks for published videos", async () => {
  await searchPublishedVideos(searchWords("cats"));
  expect(requests[0].pathname).toBe("/rest/v1/videos");
  expect(requests[0].searchParams.getAll("is_published")).toEqual(["eq.true"]);
});

it("looks for every word, in any letter case", async () => {
  expect(await titleFilters("  Funny   cats ")).toEqual(["imatch.Funny", "imatch.cats"]);
});

it("matches symbols as typed instead of as wildcards", async () => {
  expect(await titleFilters("* 100% a.b (c) d\\")).toEqual([
    "imatch.\\*",
    "imatch.100%",
    "imatch.a\\.b",
    "imatch.\\(c\\)",
    "imatch.d\\\\",
  ]);
});

it("doesn't ask at all when there is nothing to search for", async () => {
  for (const query of [undefined, ["a", "b"], "", "   ", "\0"]) {
    expect(await searchPublishedVideos(searchWords(query))).toEqual([]);
  }
  expect(requests).toEqual([]);
});

it("can't add filters of its own", async () => {
  await searchPublishedVideos(searchWords("x&is_published=eq.false"));
  expect(requests[0].searchParams.getAll("is_published")).toEqual(["eq.true"]);
});
