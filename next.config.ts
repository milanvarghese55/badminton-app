import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The preview opens this dev server from another host. Next blocks /_next
  // scripts unless that host is listed, which leaves the page on its
  // server-rendered shell.
  allowedDevOrigins: [
    "localhost",
    "127.0.0.1",
    "*.agent.cvm.dev",
    "**.agent.cvm.dev",
  ],
  cacheComponents: true,
  partialPrefetching: true,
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
