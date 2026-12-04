import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The engine ships TypeScript sources from the workspace (packages/engine).
  transpilePackages: ["@nuit-musee/engine"],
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
