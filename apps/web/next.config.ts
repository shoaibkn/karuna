import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@karuna/shared", "@karuna/ui", "@karuna/backend"],
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    remotePatterns: [
      // Convex file storage serves uploads from the deployment domain.
      { protocol: "https", hostname: "*.convex.cloud" },
      { protocol: "https", hostname: "*.convex.site" },
    ],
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
