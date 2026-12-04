import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  // The 3D world is a static app in public/monde: serve its index.html at /monde.
  async rewrites() {
    return [{ source: '/monde', destination: '/monde/index.html' }];
  },
  partialPrefetching: true,
  async redirects() {
    return [
      { source: "/", destination: "/monde/index.html", permanent: false },
      { source: "/defis/ia-qua-demander", destination: "/ia", permanent: true },
    ];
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
