/** @type {import('next').NextConfig} */
const r2Host = (() => {
  try {
    return process.env.R2_PUBLIC_BASE_URL ? new URL(process.env.R2_PUBLIC_BASE_URL).hostname : null;
  } catch {
    return null;
  }
})();

const nextConfig = {
  // Preserve Next 14's navigation cache and server-rendered metadata.
  experimental: { staleTimes: { dynamic: 30, static: 300 } },
  htmlLimitedBots: /.*/,
  // Keep the HEIC decoder's embedded WASM loader on Node's module loader.
  serverExternalPackages: ["heic-convert"],
  outputFileTracingIncludes: {
    "/api/upload": ["./assets/og/JetBrainsMono-Medium.ttf", "./assets/og/JetBrainsMono-OFL.txt"],
    "/api/upload/finish": ["./assets/og/JetBrainsMono-Medium.ttf", "./assets/og/JetBrainsMono-OFL.txt"],
    "/c/*/story": ["./assets/og/ArchivoBlack-Regular.ttf", "./assets/og/JetBrainsMono-Medium.ttf"],
    "/c/*/opengraph-image": ["./assets/og/ArchivoBlack-Regular.ttf", "./assets/og/JetBrainsMono-Medium.ttf"],
    "/opengraph-image*": ["./assets/og/ArchivoBlack-Regular.ttf", "./assets/og/JetBrainsMono-Medium.ttf"],
    "/photographers/opengraph-image*": ["./assets/og/ArchivoBlack-Regular.ttf", "./assets/og/JetBrainsMono-Medium.ttf"],
    "/editors/opengraph-image*": ["./assets/og/ArchivoBlack-Regular.ttf", "./assets/og/JetBrainsMono-Medium.ttf"],
    "/videographers/opengraph-image*": ["./assets/og/ArchivoBlack-Regular.ttf", "./assets/og/JetBrainsMono-Medium.ttf"],
  },
  images: {
    remotePatterns: [
      // Public (watermarked) uploads on Cloudflare R2
      ...(r2Host ? [{ protocol: "https", hostname: r2Host }] : []),
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "i.pravatar.cc",
      },
      // Any Supabase project storage host
      {
        protocol: "https",
        hostname: "**.supabase.co",
      },
    ],
  },
  // Short showcase URLs: rollr.in/@handle → /c/handle (same page, no redirect).
  async rewrites() {
    return [{ source: "/@:handle", destination: "/c/:handle" }];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
