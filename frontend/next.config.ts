import type { NextConfig } from "next";

// /hq is private: never indexed, never cached by a CDN or the browser.
const hqHeaders = [
  { key: "Cache-Control", value: "private, no-store, max-age=0" },
  { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
  { key: "Referrer-Policy", value: "no-referrer" },
];

const nextConfig: NextConfig = {
  async headers() {
    return [
      { source: "/hq", headers: hqHeaders },
      { source: "/hq/:path*", headers: hqHeaders },
      { source: "/api/hq/:path*", headers: hqHeaders },
    ];
  },
};

export default nextConfig;
