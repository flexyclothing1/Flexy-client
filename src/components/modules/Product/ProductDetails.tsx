/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useState, useEffect } from "react";
import { IProduct } from "@/components/modules/Admin/Product/productColumns";
import { Button } from "@/components/ui/button";
import CategoryRecommendations from "./CategoryRecommendations";
import {
  ShoppingCart,
  Heart,
  ShieldCheck,
  Truck,
  RefreshCw,
  Zap,
  Phone,
  Ruler,
  ChevronRight,
  Minus,
  Plus,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { FaWhatsapp } from "react-icons/fa";
import { ISiteSetting } from "@/types/siteSetting.types";
import { useCart } from "@/providers/CartProvider";
import { useWishlist } from "@/providers/WishlistProvider";
import { useRouter } from "next/navigation";
import ProductReviews from "./ProductReviews";
import ProductGallery from "./ProductGallery";
import Image from "next/image";
import Link from "next/link";

const formatPrice = (value: number) =>
  `Tk ${Number(value).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
import { getProductVideoEmbedUrl } from "@/lib/productVideo";
import { productToGtmItem, pushEcommerceEvent } from "@/lib/gtm";

interface ProductDetailsProps {
  product: IProduct;
  siteSettings?: ISiteSetting | null;
}

export default function ProductDetails({ product, siteSettings }: ProductDetailsProps) {
  const router = useRouter();
  const { addToCart } = useCart();
  const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlist();
  const inWishlist = isInWishlist(product.id);

  // Normalize all image URLs (handle relative paths from local server)
  const formatImageUrl = (url: string) => {
    if (!url) return "";
    if (url.startsWith("http")) return url;
    return `${process.env.NEXT_PUBLIC_API_BASE_URL?.replace("/api/v1", "") || "http://localhost:5000"}/${url}`;
  };

  // Collect product images + variant images (deduplicated)
  const productImages = (product.images || []).map(formatImageUrl).filter(Boolean);
  const variantImages = (product.variants || [])
    .map((v: any) => (v.image ? formatImageUrl(v.image) : null))
    .filter(Boolean) as string[];

  const allImages = Array.from(new Set([...productImages, ...variantImages]));

  const [activeImage, setActiveImage] = useState<string | null>(
    allImages.length > 0 ? allImages[0] : null
  );
  const [quantity, setQuantity] = useState(1);
  const [showDescription, setShowDescription] = useState(true);

  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});

  // The variant matching the chosen options; null until every option is picked
  const findVariant = (options: Record<string, string>): any => {
    if (product.type !== "VARIABLE" || !product.attributes || !product.variants) return null;
    const combo = (product.attributes as any[]).map((attr: any) => options[attr.name]);
    if (!combo.every((val) => val !== undefined && val !== "")) return null;
    const comboString = combo.join("-").toLowerCase().trim();
    return (
      (product.variants as any[]).find(
        (v) => v.combination.toLowerCase().trim() === comboString,
      ) ?? null
    );
  };
  const currentVariant = findVariant(selectedOptions);

  // Picking an option: switch to that variant's image (or the first product image)
  const selectOption = (name: string, value: string) => {
    const options = { ...selectedOptions, [name]: value };
    setSelectedOptions(options);
    const matched = findVariant(options);
    if (matched) {
      setActiveImage(matched.image ? formatImageUrl(matched.image) : (allImages[0] ?? null));
    }
  };

  // GTM: product page view, once per product
  useEffect(() => {
    pushEcommerceEvent("view_item", [productToGtmItem(product)]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product.id]);

  const displaySellPrice = currentVariant ? currentVariant.sellPrice : product.sellPrice;
  const displayRegularPrice = currentVariant ? currentVariant.regularPrice : product.regularPrice;
  // NOTE: ProductVariant uses 'quantity' field (not 'stock')
  const displayStock =
    currentVariant != null
      ? (currentVariant.quantity ?? currentVariant.stock ?? 0)
      : product.stock;

  const videoEmbedUrl = getProductVideoEmbedUrl(product.videoUrl);

  const discount =
    displayRegularPrice > displaySellPrice
      ? Math.round(
        ((displayRegularPrice - displaySellPrice) / displayRegularPrice) *
        100,
      )
      : 0;

  const isAddToCartDisabled = displayStock === 0 || (product.type === "VARIABLE" && !currentVariant);

  const phone = siteSettings?.phone?.replace(/[^\d+]/g, "");
  const whatsapp = siteSettings?.whatsapp?.replace(/[^\d]/g, "");
  const callHref = phone ? `tel:${phone}` : null;
  const whatsappHref = whatsapp
    ? `https://wa.me/${whatsapp}?text=${encodeURIComponent(`Hi, I want to know about "${product.name}"`)}`
    : null;

  const brand = (product as any).brand as
    | { id: string; name: string; logo?: string | null }
    | null
    | undefined;

  // Shown only when the admin picked a size chart for this product
  const sizeChartButton = product.sizeChart?.image ? (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          className="inline-flex items-center gap-1.5 rounded-full bg-brand-red px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm shadow-brand-red/30 transition-all hover:-translate-y-px hover:shadow-md hover:shadow-brand-red/30"
        >
          <Ruler className="h-3.5 w-3.5" />
          Size Guide
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Size Chart</DialogTitle>
          <DialogDescription>{product.sizeChart.name}</DialogDescription>
        </DialogHeader>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={product.sizeChart.image}
          alt={`${product.sizeChart.name} size chart`}
          className="w-full rounded-lg object-contain"
        />
      </DialogContent>
    </Dialog>
  ) : null;

  return (
    <div className="bg-background pt-8 pb-16">
      <div className="max-w-8xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* Image Gallery: click the image for the full-screen viewer */}
          <ProductGallery
            images={allImages}
            activeImage={activeImage}
            onChange={setActiveImage}
            name={product.name}
            discount={discount}
          />

          {/* Product Info: sticks beside the gallery on desktop */}
          <div className="flex flex-col lg:sticky lg:top-24 lg:self-start">
            {/* Brand · Category */}
            {(brand || product.category) && (
              <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
                {brand && (
                  <Link
                    href={`/products?brandId=${brand.id}`}
                    className="inline-flex items-center gap-2 font-semibold uppercase tracking-wider text-foreground transition-colors hover:text-primary"
                  >
                    {brand.logo && (
                      <span className="relative h-7 w-7 overflow-hidden rounded-full border bg-white">
                        <Image src={brand.logo} alt="" fill sizes="28px" className="object-contain p-0.5" />
                      </span>
                    )}
                    {brand.name}
                  </Link>
                )}
                {brand && product.category && <span className="h-4 w-px bg-border" />}
                {product.category && (
                  <Link
                    href={`/products?categoryId=${product.category.id}`}
                    className="text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {product.category.name}
                  </Link>
                )}
              </div>
            )}

            <h1 className="text-2xl font-semibold leading-tight tracking-tight text-foreground sm:text-3xl">
              {product.name}
            </h1>

            {/* Price + stock */}
            <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
              <span className="text-2xl font-bold text-foreground sm:text-3xl">
                {formatPrice(displaySellPrice)}
              </span>
              {discount > 0 && (
                <>
                  <span className="text-base text-muted-foreground line-through">
                    {formatPrice(displayRegularPrice)}
                  </span>
                  <span className="rounded-full bg-destructive/10 px-2.5 py-0.5 text-xs font-semibold text-destructive">
                    Save {discount}%
                  </span>
                </>
              )}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
              <span
                className={`inline-flex items-center gap-1.5 font-medium ${displayStock > 0 ? "text-emerald-600 dark:text-emerald-400" : "text-destructive"}`}
              >
                <span className={`h-2 w-2 rounded-full ${displayStock > 0 ? "bg-emerald-500" : "bg-destructive"}`} />
                {displayStock > 0 ? "In stock" : "Out of stock"}
              </span>
              {(currentVariant?.sku || product.sku) && (
                <span className="text-muted-foreground">
                  SKU: {currentVariant?.sku || product.sku}
                </span>
              )}
            </div>

            {product.shortDescription && (
              <div
                className="mt-5 text-[15px] leading-relaxed text-muted-foreground [&>p]:mb-2 [&>ul]:list-disc [&>ul]:pl-5 [&>ul]:space-y-1 [&>ol]:list-decimal [&>ol]:pl-5 [&>strong]:font-bold [&>a]:text-primary [&>a]:underline"
                dangerouslySetInnerHTML={{ __html: product.shortDescription }}
              />
            )}

            <div className="my-6 h-px bg-border" />

            {/* Variable Product Options */}
            {product.type === "VARIABLE" && product.attributes && (
              <div className="mb-6 space-y-5">
                {product.attributes.map((attr: any, attrIndex: number) => (
                  <div key={attr.name} className="space-y-2.5">
                    <div className="flex items-center gap-3">
                      <h4 className="text-sm text-muted-foreground">
                        <span className="font-semibold text-foreground">{attr.name}</span>
                        {selectedOptions[attr.name] && <>: {selectedOptions[attr.name]}</>}
                      </h4>
                      {attrIndex === 0 && sizeChartButton}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {attr.values.map((val: string) => {
                        const isSelected = selectedOptions[attr.name] === val;
                        return (
                          <button
                            key={val}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => selectOption(attr.name, val)}
                            className={`min-w-16 rounded-full border px-5 py-2.5 text-sm font-semibold transition-all ${isSelected
                              ? "border-brand-red bg-brand-red text-white shadow-sm shadow-brand-red/30"
                              : "border-border bg-background text-foreground hover:border-brand-red hover:text-brand-red"
                              }`}
                          >
                            {val}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Size chart for simple products (variable ones show it beside the first option) */}
            {!(product.type === "VARIABLE" && product.attributes?.length) && sizeChartButton && (
              <div className="mb-6">{sizeChartButton}</div>
            )}

            {/* Quantity + Wishlist */}
            <p className="mb-2 text-sm font-semibold text-foreground">Quantity</p>
            <div className="flex items-center justify-between gap-3">
              <div className="flex h-11 shrink-0 items-stretch overflow-hidden rounded-lg border border-brand-red/30 bg-background">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  className="flex w-11 items-center justify-center text-brand-red transition-colors hover:bg-brand-red/10 disabled:opacity-40"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1 || displayStock === 0}
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="flex w-12 items-center justify-center border-x border-brand-red/30 text-sm font-bold tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  className="flex w-11 items-center justify-center text-brand-red transition-colors hover:bg-brand-red/10 disabled:opacity-40"
                  onClick={() => setQuantity((q) => Math.min(displayStock, q + 1))}
                  disabled={quantity >= displayStock || displayStock === 0}
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <button
                type="button"
                aria-pressed={inWishlist}
                className={`inline-flex h-11 items-center gap-2 rounded-full border px-5 text-sm font-medium transition-colors ${inWishlist
                  ? "border-brand-red bg-brand-red/10 text-brand-red"
                  : "border-brand-red/30 text-brand-red hover:bg-brand-red/5"
                  }`}
                onClick={() => {
                  if (inWishlist) {
                    removeFromWishlist(product.id);
                  } else {
                    addToWishlist(product);
                  }
                }}
              >
                <Heart className="h-4 w-4" fill={inWishlist ? "currentColor" : "none"} />
                {inWishlist ? "In Wishlist" : "Add to Wishlist"}
              </button>
            </div>

            {/* Add to Cart + Order Now */}
            <div className="mt-4 grid grid-cols-2 gap-3">
              <Button
                size="lg"
                variant="outline"
                className="h-13 rounded-xl border-brand-red text-base font-semibold text-brand-red hover:bg-brand-red/5 hover:text-brand-red"
                disabled={isAddToCartDisabled}
                onClick={() => addToCart(product, quantity, currentVariant?.id)}
              >
                <ShoppingCart className="mr-2 h-5 w-5" />
                Add to Cart
              </Button>
              <Button
                size="lg"
                className="h-13 rounded-xl bg-linear-to-r from-brand-red to-[#9e0f17] text-base font-semibold text-white shadow-md shadow-brand-red/30 transition-all hover:-translate-y-px hover:shadow-lg hover:shadow-brand-red/40 dark:to-[#c8111b]"
                disabled={isAddToCartDisabled}
                onClick={() => {
                  router.push(
                    `/checkout?productId=${product.id}&quantity=${quantity}&name=${encodeURIComponent(product.name)}&price=${displaySellPrice}&variantId=${currentVariant?.id || ""}&variantName=${currentVariant ? encodeURIComponent(currentVariant.combination) : ""}&image=${encodeURIComponent(activeImage || "")}`,
                  );
                }}
              >
                <Zap className="mr-2 h-5 w-5" />
                Order Now
              </Button>
            </div>

            {product.type === "VARIABLE" && !currentVariant && (
              <p className="mt-2 text-xs text-muted-foreground">
                Select {(product.attributes as any[] | undefined)?.map((a: any) => a.name.toLowerCase()).join(" and ")} to continue
              </p>
            )}

            {/* Call / WhatsApp, numbers from Dashboard → Site Settings */}
            {(callHref || whatsappHref) && (
              <div className="mt-3 grid grid-cols-2 gap-3">
                {callHref && (
                  <Button asChild variant="outline" className={`h-11 rounded-xl ${whatsappHref ? "" : "col-span-2"}`}>
                    <a href={callHref}>
                      <Phone className="mr-2 h-4 w-4" />
                      Call Now
                    </a>
                  </Button>
                )}
                {whatsappHref && (
                  <Button asChild className={`h-11 rounded-xl bg-[#25D366] text-white hover:bg-[#1ebe5b] ${callHref ? "" : "col-span-2"}`}>
                    <a href={whatsappHref} target="_blank" rel="noopener noreferrer">
                      <FaWhatsapp className="mr-2 h-4 w-4" />
                      WhatsApp
                    </a>
                  </Button>
                )}
              </div>
            )}

            {/* Features/Guarantees */}
            <ul className="mt-8 grid grid-cols-1 divide-y border sm:grid-cols-3 sm:divide-x sm:divide-y-0">
              {[
                { icon: Truck, title: "Fast Delivery", text: "Across the country" },
                { icon: ShieldCheck, title: "Secure Payment", text: "100% safe transactions" },
                { icon: RefreshCw, title: "Easy Returns", text: "7-day return policy" },
              ].map(({ icon: Icon, title, text }) => (
                <li key={title} className="flex items-center gap-3 p-4">
                  <Icon className="h-5 w-5 shrink-0 text-foreground" />
                  <div>
                    <p className="text-sm font-semibold text-foreground">{title}</p>
                    <p className="text-xs text-muted-foreground">{text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Separated Bottom Section: Description / Reviews & Recommendations */}
        <div className="mt-16 text-left w-full">
          {/* Description / Reviews Toggle */}
          <div className="mb-6">
            <div className="flex gap-2 mb-6 border-b pb-0">
              <button
                className={`px-6 py-3 font-semibold focus:outline-none transition-colors border-b-2 ${showDescription ? "border-foreground text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}
                onClick={() => setShowDescription(true)}
              >
                Description
              </button>
              <button
                className={`px-6 py-3 font-semibold focus:outline-none transition-colors border-b-2 ${!showDescription ? "border-foreground text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}
                onClick={() => setShowDescription(false)}
              >
                Reviews
              </button>
            </div>

            {/* Description Content */}
            {showDescription && (
              <div className="mt-4 bg-card text-card-foreground p-6 sm:p-8 rounded-2xl border border-border shadow-sm">
                <h3 className="text-2xl font-bold text-foreground mb-6 tracking-tight">
                  Product Description
                </h3>
                <div
                  className="prose prose-slate dark:prose-invert max-w-none text-muted-foreground leading-relaxed [&>ul]:list-disc [&>ul]:pl-5 [&>ul>li]:mb-1 [&>p]:mb-3 [&>strong]:font-bold"
                  dangerouslySetInnerHTML={{
                    __html:
                      (product as any).description ||
                      product.shortDescription,
                  }}
                />

                {videoEmbedUrl && (
                  <div className="mt-10">
                    <h3 className="text-2xl font-bold text-foreground mb-6 tracking-tight">
                      Product Video
                    </h3>
                    <div className="mx-auto aspect-video w-full max-w-3xl overflow-hidden rounded-2xl bg-black shadow-lg ring-1 ring-black/5">
                      <iframe
                        src={videoEmbedUrl}
                        title={`${product.name} video`}
                        className="h-full w-full"
                        loading="lazy"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        allowFullScreen
                      />
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Product Reviews */}
          {!showDescription && (
            <div className="mt-4 bg-card text-card-foreground p-6 sm:p-8 rounded-2xl border border-border shadow-sm">
              <ProductReviews productId={product.id} />
            </div>
          )}

          {/* Category Recommendations */}
          <div className="mt-16">
            {product.category?.id && (
              <CategoryRecommendations
                categoryId={product.category.id}
                currentProductId={product.id}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
