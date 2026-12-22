import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false, // the dev badge sits on top of the mobile tab bar
  cacheComponents: true,
  partialPrefetching: true,
  // The signed-in app loads its data in the browser, so instant-navigation checks only apply where a page opts in.
  experimental: { instantInsights: { validationLevel: "manual-warning" } },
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
