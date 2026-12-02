// The live storefront address, used for canonical links, the sitemap,
// robots.txt, share previews and structured data. Set NEXT_PUBLIC_SITE_URL
// to the real domain (e.g. https://flexy.com.bd) on the hosting platform.
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
).replace(/\/+$/, "");

export const SITE_NAME = "Flexy";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000/api/v1";

export const absoluteUrl = (path = "/") =>
  `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
