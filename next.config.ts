import type { NextConfig } from "next";

// The Express API (separate repo/deployment). Browser calls to /api/* are proxied there, so
// they stay same-origin and the httpOnly token cookie is first-party on this domain.
const apiUrl = (process.env.API_URL ?? "http://localhost:4000").replace(/\/$/, "");

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  async rewrites() {
    // Default (afterFiles) rewrites run after this app's own routes, so /api/revalidate stays here.
    return [{ source: "/api/:path*", destination: `${apiUrl}/api/:path*` }];
  },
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
