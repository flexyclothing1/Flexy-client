/* eslint-disable @typescript-eslint/no-explicit-any */
import ProductDetails from "@/components/modules/Product/ProductDetails";
import JsonLd from "@/components/shared/JsonLd";
import { getProductBySlug } from "@/services/product.services";
import { getSiteSettings } from "@/services/siteSetting.services";
import { SITE_NAME, absoluteUrl } from "@/lib/site";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";

// generateMetadata and the page both need the product; one request serves both
const loadProduct = cache((slug: string) => getProductBySlug(slug));

interface Props {
  params: Promise<{ slug: string }>;
}

// Plain text from the editor's HTML, entities decoded, cut at a word
const toPlainText = (html?: string | null, max = 160) => {
  if (!html) return "";
  const text = html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).replace(/\s+\S*$/, "")}…`;
};

const describe = (product: any) =>
  toPlainText(product.shortDescription) ||
  toPlainText(product.description) ||
  `Buy ${product.name} online from ${SITE_NAME} at the best price in Bangladesh, with delivery across the country.`;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  try {
    const product = (await loadProduct(slug))?.data;
    if (!product) return { title: "Product Not Found", robots: { index: false } };

    const url = `/products/${product.slug}`;
    const description = describe(product);
    const images = (product.images || []).slice(0, 4).map((src: string) => ({
      url: src,
      alt: product.name,
    }));

    return {
      title: `${product.name} | ${SITE_NAME}`,
      description,
      alternates: { canonical: url },
      openGraph: {
        type: "website",
        url,
        title: product.name,
        description,
        siteName: SITE_NAME,
        ...(images.length > 0 && { images }),
      },
      twitter: {
        card: "summary_large_image",
        title: product.name,
        description,
        ...(images.length > 0 && { images: images.map((i: { url: string }) => i.url) }),
      },
    };
  } catch {
    return { title: `Product | ${SITE_NAME}` };
  }
}

// schema.org Product: lets Google show price, stock and rating in results
function productStructuredData(product: any) {
  const url = absoluteUrl(`/products/${product.slug}`);
  const variants: any[] = product.type === "VARIABLE" ? product.variants || [] : [];
  const inStock =
    variants.length > 0
      ? variants.some((v) => (v.quantity ?? 0) > 0)
      : (product.stock ?? 0) > 0;
  const availability = `https://schema.org/${inStock ? "InStock" : "OutOfStock"}`;
  const prices = variants.length > 0 ? variants.map((v) => Number(v.sellPrice)) : [];

  const offers =
    prices.length > 0 && Math.min(...prices) !== Math.max(...prices)
      ? {
          "@type": "AggregateOffer",
          priceCurrency: "BDT",
          lowPrice: Math.min(...prices),
          highPrice: Math.max(...prices),
          offerCount: variants.length,
          availability,
          url,
        }
      : {
          "@type": "Offer",
          priceCurrency: "BDT",
          price: prices[0] ?? Number(product.sellPrice),
          availability,
          itemCondition: "https://schema.org/NewCondition",
          url,
          seller: { "@type": "Organization", name: SITE_NAME },
        };

  const ratings: number[] = (product.reviews || [])
    .map((r: any) => Number(r.rating))
    .filter((n: number) => n >= 1 && n <= 5);

  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: describe(product),
    url,
    image: product.images || [],
    ...(product.sku && { sku: product.sku }),
    ...(product.brand?.name && { brand: { "@type": "Brand", name: product.brand.name } }),
    ...(product.category?.name && { category: product.category.name }),
    offers,
  };

  if (ratings.length > 0) {
    data.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1),
      reviewCount: ratings.length,
    };
  }

  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
      { "@type": "ListItem", position: 2, name: "Products", item: absoluteUrl("/products") },
      ...(product.category
        ? [
            {
              "@type": "ListItem",
              position: 3,
              name: product.category.name,
              item: absoluteUrl(`/products?categoryId=${product.category.id}`),
            },
          ]
        : []),
      {
        "@type": "ListItem",
        position: product.category ? 4 : 3,
        name: product.name,
        item: url,
      },
    ],
  };

  return [data, breadcrumb];
}

export default async function ProductDetailsPage({ params }: Props) {
  const { slug } = await params;
  // Started now so it loads alongside the product
  const siteSettingsPromise = getSiteSettings()
    .then((res) => res.data)
    .catch(() => null);

  let product = null;
  let hasError = false;

  try {
    const response = await loadProduct(slug);
    product = response?.data;
  } catch {
    hasError = true;
  }

  if (hasError) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center space-y-4">
          <h1 className="text-3xl font-bold text-destructive">Error</h1>
          <p className="text-muted-foreground">
            Failed to load product details. Please try again later.
          </p>
        </div>
      </div>
    );
  }

  // Unknown, deleted or draft product: a real 404, so search engines drop it
  if (!product) notFound();

  const siteSettings = await siteSettingsPromise;

  return (
    <>
      <JsonLd data={productStructuredData(product)} />
      <ProductDetails product={product} siteSettings={siteSettings} />
    </>
  );
}
