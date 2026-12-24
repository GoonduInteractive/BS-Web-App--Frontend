import type { NextConfig } from "next";

if (!process.env.NEXT_PUBLIC_API_URL) {
  throw new Error("NEXT_PUBLIC_API_URL is not set. Copy .env.example to .env, and set it in the host's environment to deploy.");
}

const RENAMED_ARTICLES: Record<string, string> = {
  "what-is-lorem-ipsum": "goondu-games-joins-playstation-partners",
  "combat-update-1-1-released": "beyond-service-wins-90k-at-hedera-africa-hackathon-2025",
};

const nextConfig: NextConfig = {
  devIndicators: false,
  images: {
    formats: ["image/avif", "image/webp"],
  },
  async redirects() {
    return [
      { source: "/", destination: "/en", permanent: false },
      // renamed articles keep their old URLs
      ...Object.entries(RENAMED_ARTICLES).map(([from, to]) => ({
        source: `/:locale(en|ig)/news/${from}`,
        destination: `/:locale/news/${to}`,
        permanent: true,
      })),
      // the Competition page became Tournament
      { source: "/:locale(en|ig)/competition", destination: "/:locale/tournament", permanent: true },
      { source: "/:locale(en|ig)/competition/:slug", destination: "/:locale/tournament/:slug", permanent: true },
    ];
  },
  async rewrites() {
    return [
      { source: "/admin", destination: "/admin/index.html" },
    ];
  },
  async headers() {
    return [
      {
        source: "/admin/:path*",
        headers: [{ key: "Cache-Control", value: "no-store, must-revalidate" }],
      },
    ];
  },
};

export default nextConfig;
