import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Strict Mode's double mount in development breaks @imagekit/video-player.
  reactStrictMode: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
