import type { NextConfig } from "next";

/** Fully static PWA (works on Vercel or any static host). */
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  reactStrictMode: true,
};

export default nextConfig;
