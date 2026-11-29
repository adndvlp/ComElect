import { withPayload } from "@payloadcms/next/withPayload";
import type { NextConfig } from "next";

const production = process.env.NODE_ENV === "production";
const remotePatterns: NonNullable<NextConfig["images"]>["remotePatterns"] = production ? [] : [
  { protocol: "http", hostname: "localhost" },
  { protocol: "https", hostname: "localhost" },
];

if (process.env.NEXT_PUBLIC_MEDIA_HOSTNAME) {
  remotePatterns.push({
    protocol: "https",
    hostname: process.env.NEXT_PUBLIC_MEDIA_HOSTNAME,
  });
}

const nextConfig: NextConfig = {
  async headers() {
    const headers = [
      { key: "Referrer-Policy", value: "no-referrer" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "DENY" },
    ];
    if (production) headers.push({
      key: "Content-Security-Policy",
      value: [
        "default-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        "frame-ancestors 'none'",
        "form-action 'self'",
        "script-src 'self' 'unsafe-inline' https://js.stripe.com https://*.js.stripe.com",
        "style-src 'self' 'unsafe-inline'",
        "font-src 'self' data:",
        "img-src 'self' data: blob: https:",
        "connect-src 'self' https://api.stripe.com https://r.stripe.com https://m.stripe.com https://m.stripe.network",
        "frame-src https://js.stripe.com https://*.js.stripe.com https://hooks.stripe.com",
        "worker-src 'self' blob:",
      ].join("; "),
    });
    return [{ source: "/:path*", headers }];
  },
  images: {
    remotePatterns,
    unoptimized: process.env.NODE_ENV === "development",
    formats: ["image/webp"],
  },
};

export default withPayload(nextConfig);
