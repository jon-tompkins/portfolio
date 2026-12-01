import type { NextConfig } from "next";

// /hq is private: never indexed, never cached by Vercel or browsers.
const privateHeaders = [
  { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
  { key: "Cache-Control", value: "private, no-store, max-age=0" },
  { key: "Referrer-Policy", value: "no-referrer" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
];

const nextConfig: NextConfig = {
  async headers() {
    return [
      { source: "/hq", headers: privateHeaders },
      { source: "/hq/:path*", headers: privateHeaders },
      { source: "/api/hq/:path*", headers: privateHeaders },
    ];
  },
};

export default nextConfig;
