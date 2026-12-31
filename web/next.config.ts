import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  // Runs Tailwind on the CSS files.
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;
