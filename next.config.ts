import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  reactStrictMode: true,
  // Do not announce the framework to visitors.
  poweredByHeader: false,
  // No page uses a remote image through the optimizer, so strangers must not be able to use it either.
  images: {
    remotePatterns: [],
  },
  // Service Worker is served from /public/sw.js
  headers: async () => [
    {
      // No other site may put these pages inside a frame (click-stealing), and browsers must not guess file types.
      source: "/:path*",
      headers: [
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      ],
    },
    {
      // Kigali pack files are requested with ?v=<build>, so they can be cached for a long time.
      source: "/kigali/:path*",
      headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
    },
    {
      source: "/kigali/index.json",
      headers: [{ key: "Cache-Control", value: "public, max-age=300, s-maxage=300, stale-while-revalidate=3600" }],
    },
    {
      source: "/sw.js",
      headers: [
        {
          key: "Cache-Control",
          value: "public, max-age=0, must-revalidate",
        },
        {
          key: "Service-Worker-Allowed",
          value: "/",
        },
      ],
    },
  ],
};

export default nextConfig;
