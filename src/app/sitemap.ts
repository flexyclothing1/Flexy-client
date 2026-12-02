import type { MetadataRoute } from "next";
import { API_BASE_URL, absoluteUrl } from "@/lib/site";

// Rebuilt at most once an hour, so new products show up without a deploy
export const revalidate = 3600;

const PAGE_SIZE = 500;

type Listed = { slug: string; updatedAt?: string };

// Every page of a public list endpoint (products are ACTIVE by default,
// blogs are published only)
async function fetchAll(path: string, extra = ""): Promise<Listed[]> {
  const items: Listed[] = [];
  for (let page = 1; page <= 50; page++) {
    try {
      const res = await fetch(
        `${API_BASE_URL}${path}?page=${page}&limit=${PAGE_SIZE}${extra}`,
        { next: { revalidate } },
      );
      if (!res.ok) break;
      const json = await res.json();
      const data: Listed[] = json?.data ?? [];
      items.push(...data.filter((d) => d?.slug));
      const totalPages = json?.meta?.totalPages ?? 1;
      if (page >= totalPages || data.length === 0) break;
    } catch {
      break; // backend down: still serve the static pages
    }
  }
  return items;
}

const lastMod = (d?: string) => (d ? new Date(d) : new Date());

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, outOfStock, blogs] = await Promise.all([
    fetchAll("/products", "&view=card"),
    fetchAll("/products", "&view=card&status=OUT_OF_STOCK"),
    fetchAll("/blogs"),
  ]);

  const staticPages: MetadataRoute.Sitemap = [
    { url: absoluteUrl("/"), changeFrequency: "daily", priority: 1 },
    { url: absoluteUrl("/products"), changeFrequency: "daily", priority: 0.9 },
    { url: absoluteUrl("/blogs"), changeFrequency: "weekly", priority: 0.6 },
    { url: absoluteUrl("/about"), changeFrequency: "monthly", priority: 0.5 },
    { url: absoluteUrl("/contact"), changeFrequency: "monthly", priority: 0.5 },
    { url: absoluteUrl("/faq"), changeFrequency: "monthly", priority: 0.4 },
    { url: absoluteUrl("/privacy"), changeFrequency: "yearly", priority: 0.2 },
    { url: absoluteUrl("/terms"), changeFrequency: "yearly", priority: 0.2 },
    { url: absoluteUrl("/refund-policy"), changeFrequency: "yearly", priority: 0.2 },
  ];

  const productPages: MetadataRoute.Sitemap = [...products, ...outOfStock].map((p) => ({
    url: absoluteUrl(`/products/${p.slug}`),
    lastModified: lastMod(p.updatedAt),
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const blogPages: MetadataRoute.Sitemap = blogs.map((b) => ({
    url: absoluteUrl(`/blogs/${b.slug}`),
    lastModified: lastMod(b.updatedAt),
    changeFrequency: "monthly",
    priority: 0.5,
  }));

  return [...staticPages, ...productPages, ...blogPages];
}
