import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// Shop pages are open to search engines; accounts, checkout and the admin
// dashboard are not worth indexing (and are private).
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/admin",
        "/dashboard",
        "/api",
        "/cart",
        "/checkout",
        "/order-confirmation",
        "/payment-failed",
        "/track-order",
        "/login",
        "/register",
        "/forgot-password",
        "/verify-email",
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
