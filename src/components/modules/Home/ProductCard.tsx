"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Package } from "lucide-react";
import { IProduct } from "@/components/modules/Admin/Product/productColumns";
import { productToGtmItem, pushEcommerceEvent } from "@/lib/gtm";
import { cn } from "@/lib/utils";

const SWIPE_PX = 40;
// While the mouse rests on a card, the images play in a loop at this pace
const HOVER_SLIDE_MS = 1200;
const SIZES =
  "(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw";

const formatPrice = (value: number) =>
  `Tk ${value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

// Storefront product card: tall image, name and price underneath.
// Desktop: hovering plays every image in a loop (second image first) and
// shows two arrows to step through them. Phone: swipe the image sideways.
export default function ProductCard({ product }: { product: IProduct }) {
  const href = `/products/${product.slug}`;
  const images = product.images || [];
  const count = images.length;
  const hasDiscount = product.regularPrice > product.sellPrice;

  const [index, setIndex] = useState(0);
  // Images are only mounted once they are about to be shown, so a grid of
  // cards doesn't download every gallery image up front.
  const [mounted, setMounted] = useState(Math.min(count, 2));
  const touchX = useRef<number | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const show = (next: number) => {
    const i = (next + count) % count;
    setIndex(i);
    setMounted((m) => Math.max(m, Math.min(count, i + 2)));
  };

  // Hover slideshow: next image every HOVER_SLIDE_MS, wrapping to the first
  const stopLoop = () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  };
  const startLoop = () => {
    stopLoop();
    setMounted(count); // the loop will reach every image, so load them now
    timer.current = setInterval(
      () => setIndex((current) => (current + 1) % count),
      HOVER_SLIDE_MS,
    );
  };
  useEffect(() => stopLoop, []);

  // An arrow click restarts the timer so the chosen image stays a full beat
  const step = (e: React.MouseEvent, dir: 1 | -1) => {
    e.preventDefault();
    e.stopPropagation();
    show(index + dir);
    startLoop();
  };

  const track = () => pushEcommerceEvent("select_item", [productToGtmItem(product)]);

  return (
    <div className="group flex h-full flex-col">
      <div
        className="relative aspect-2/3 w-full touch-pan-y overflow-hidden bg-muted"
        onMouseEnter={() => {
          // Touch screens fire a fake mouseenter on tap; only real hovers count
          if (count < 2 || !window.matchMedia("(hover: hover)").matches) return;
          show(1);
          startLoop();
        }}
        onMouseLeave={() => {
          stopLoop();
          if (count > 1) setIndex(0);
        }}
        onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touchX.current === null || count < 2) return;
          const dx = e.changedTouches[0].clientX - touchX.current;
          touchX.current = null;
          if (Math.abs(dx) > SWIPE_PX) show(index + (dx < 0 ? 1 : -1));
        }}
      >
        <Link href={href} onClick={track} aria-label={product.name} className="absolute inset-0">
          {count > 0 ? (
            images.slice(0, mounted).map((src, i) => (
              <Image
                key={src + i}
                src={src}
                alt={i === 0 ? product.name : ""}
                fill
                sizes={SIZES}
                className={cn(
                  "object-cover transition-opacity duration-500",
                  i === index ? "opacity-100" : "opacity-0",
                )}
              />
            ))
          ) : (
            <span className="flex h-full w-full items-center justify-center">
              <Package className="h-10 w-10 text-muted-foreground/40" />
            </span>
          )}
        </Link>

        {/* Labels */}
        <div className="pointer-events-none absolute left-2 top-2 flex flex-col gap-1">
          {product.stock === 0 && (
            <span className="bg-background/90 px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide text-foreground">
              Sold out
            </span>
          )}
          {hasDiscount && (
            <span className="bg-destructive px-2 py-0.5 text-[11px] font-medium text-white">
              -{Math.round(((product.regularPrice - product.sellPrice) / product.regularPrice) * 100)}%
            </span>
          )}
        </div>

        {count > 1 && (
          <>
            {/* Arrows: on hover with a mouse, hidden on touch screens */}
            <button
              type="button"
              aria-label="Previous image"
              onClick={(e) => step(e, -1)}
              className="absolute left-2 top-1/2 hidden h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-background/90 text-foreground opacity-0 shadow transition-opacity hover:bg-background group-hover:opacity-100 [@media(hover:hover)]:flex"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Next image"
              onClick={(e) => step(e, 1)}
              className="absolute right-2 top-1/2 hidden h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-background/90 text-foreground opacity-0 shadow transition-opacity hover:bg-background group-hover:opacity-100 [@media(hover:hover)]:flex"
            >
              <ChevronRight className="h-4 w-4" />
            </button>

            {/* Dots: which image is showing */}
            <div className="pointer-events-none absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-1">
              {images.map((_, i) => (
                <span
                  key={i}
                  className={cn(
                    "h-1.5 rounded-full bg-white shadow transition-all",
                    i === index ? "w-4" : "w-1.5 opacity-60",
                  )}
                />
              ))}
            </div>
          </>
        )}
      </div>

      <Link href={href} onClick={track} className="mt-3 flex flex-1 flex-col gap-1">
        <h3 className="line-clamp-2 text-sm leading-snug text-foreground underline-offset-4 group-hover:underline md:text-[15px]">
          {product.name}
        </h3>
        <div className="flex flex-wrap items-baseline gap-x-2 text-xs md:text-sm">
          <span className="text-muted-foreground">{formatPrice(product.sellPrice)}</span>
          {hasDiscount && (
            <span className="text-muted-foreground/70 line-through">
              {formatPrice(product.regularPrice)}
            </span>
          )}
        </div>
      </Link>
    </div>
  );
}
