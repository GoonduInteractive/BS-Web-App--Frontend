import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/*/profile",
        "/*/merch/cart",
        "/*/merch/checkout",
        "/*/hedera/hub",
        "/*/hedera/connect",
        "/*/hedera/exclusives",
        "/*/hedera/checkout",
        "/*/hedera/order",
        "/*/hedera/prize",
        "/*/hedera/activity",
        "/admin",
      ],
    },
    sitemap: `${SITE_URL.origin}/sitemap.xml`,
    host: SITE_URL.origin,
  };
}
