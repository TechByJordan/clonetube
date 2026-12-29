"use client";

import "@imagekit/video-player/styles.css";
import "./player.css";
import type { IKPlayerOptions } from "@imagekit/video-player/react";
import dynamic from "next/dynamic";
import { useMemo } from "react";
import { STREAM_QUALITIES } from "@/lib/video-rules";

// The player needs a browser, so the server skips it.
const IKVideoPlayer = dynamic(
  () => import("@imagekit/video-player/react").then((module) => module.IKVideoPlayer),
  { ssr: false },
);

const videoJsOptions = { controls: true };

async function requestSignedLink(videoId: string, url: string): Promise<string> {
  const response = await fetch("/api/sign", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ videoId, url }),
  });
  if (!response.ok) throw new Error("This video isn't available.");
  return response.text();
}

/**
 * Give this a `key` of the video's id: changing the props alone doesn't load
 * another video. Only render it for people who may play the video.
 */
export function Player({
  videoId,
  title,
  src,
  poster,
}: {
  videoId: string;
  title: string;
  /** Unsigned. The player has each address signed as it needs it. */
  src: string;
  poster: string;
}) {
  // A new options object would rebuild the player, so keep the same one.
  const ikOptions = useMemo<IKPlayerOptions>(
    () => ({
      imagekitId: process.env.NEXT_PUBLIC_IMAGEKIT_ID!,
      seekThumbnails: true,
      floatingWhenNotVisible: "right",
      abs: { protocol: "hls", sr: STREAM_QUALITIES },
      // ImageKit prepares a new video the first time it is opened, which can
      // take a few minutes. Ask every 10 seconds for up to 5 minutes.
      maxTries: 30,
      delayInMS: 10_000,
      analytics: { enabled: false },
      signerFn: (url) => requestSignedLink(videoId, url),
    }),
    [videoId],
  );
  const source = useMemo(
    () => ({ src, poster: { src: poster }, info: { title } }),
    [src, poster, title],
  );

  return (
    <div className="player-frame aspect-video overflow-hidden rounded-lg bg-raised">
      <IKVideoPlayer
        ikOptions={ikOptions}
        videoJsOptions={videoJsOptions}
        source={source}
      />
    </div>
  );
}
