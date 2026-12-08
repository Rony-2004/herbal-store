import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  // Native/server packages must be loaded by Node, not bundled.
  serverExternalPackages: ["@node-rs/argon2", "sharp", "pg"],
  turbopack: { root: __dirname },
  experimental: {
    // Three 5 MB product photos plus form fields.
    serverActions: { bodySizeLimit: "16mb" },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default config;
