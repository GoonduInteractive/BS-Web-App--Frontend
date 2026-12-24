import type { MetadataRoute } from "next";

import { SITE_NAME } from "@/lib/seo";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE_NAME,
    short_name: "Beyond Service",
    description: "The official site for Beyond Service: Trial of the Gods, by Goondu Games Studio.",
    start_url: "/",
    display: "standalone",
    background_color: "#000000",
    theme_color: "#000000",
    icons: [
      { src: "/assets/brand/android-chrome-192x192.png", sizes: "192x192", type: "image/png" },
      { src: "/assets/brand/android-chrome-512x512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
