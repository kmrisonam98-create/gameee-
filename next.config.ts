import type { NextConfig } from "next";
const config: NextConfig = {
  poweredByHeader: false,
  images: { unoptimized: true },
  devIndicators: false,
  outputFileTracingRoot: process.cwd(),
  serverExternalPackages: ["firebase-admin"],
  experimental: { cpus: 3 },
  async redirects() {
    return [
      {
        source: "/games/shaadi-ka-lafda",
        destination: "/games/bhoot-se-bhaag",
        permanent: true,
      },
    ];
  },
  async headers() {
    const assetHeaders = [
      {
        key: "Cache-Control",
        value: "public, max-age=86400, stale-while-revalidate=604800",
      },
    ];
    return [
      { source: "/art/:path*", headers: assetHeaders },
      { source: "/plays/:path*", headers: assetHeaders },
      { source: "/arcade.mp3", headers: assetHeaders },
      {
        source: "/:path*",
        headers: [
          { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
          { key: "X-Permitted-Cross-Domain-Policies", value: "none" },
          { key: "Strict-Transport-Security", value: "max-age=31536000" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          {
            key: "Cross-Origin-Opener-Policy",
            value: "same-origin-allow-popups",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
};
export default config;
