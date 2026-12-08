import path from "node:path";
import type { NextConfig } from "next";

// EXPORT=1 builds a fully static site into out/ (GitHub Pages). Dev and normal builds are unchanged.
// Use a user-site repo (wilson-3097.github.io) or a custom domain: asset URLs are root-relative, so no basePath.
const exportStatic = process.env.EXPORT === "1";
const nextConfig: NextConfig = {
  outputFileTracingRoot: path.join(__dirname),
  reactStrictMode: true,
  distDir: process.env.NEXT_DIST_DIR || ".next",
  poweredByHeader: false,
  devIndicators: false, // no dev badge in the corner
  ...(exportStatic && { output: "export", trailingSlash: true, images: { unoptimized: true } }),
};
export default nextConfig;
