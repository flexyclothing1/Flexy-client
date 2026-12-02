/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { getAllCategories } from "@/services/public.services";
import { Skeleton } from "@/components/ui/skeleton";

const MAX_ITEMS = 12;

// Card widths: ~2.2 cards on phones up to ~5.2 on wide screens, so the next
// card always peeks in from the right and hints that the row scrolls.
const CARD =
  "w-[44%] shrink-0 snap-start sm:w-[31%] lg:w-[23.5%] xl:w-[19%]";

// "Shop by Collection": tall portrait images with the name underneath,
// one side-scrolling row. Uses active categories that have an image.
export default function ShopByCollection() {
  const scroller = useRef<HTMLDivElement>(null);

  const { data, isLoading } = useQuery({
    // Own key: this asks for every category, not the default 10
    queryKey: ["categories", "home-top-level"],
    queryFn: () => getAllCategories({ limit: "200" }),
    staleTime: 10 * 60 * 1000,
  });

  // Active top-level categories, in admin order
  const collections = (
    data?.data?.filter((c: any) => c.isActive !== false && !c.parentId) || []
  ).slice(0, MAX_ITEMS);

  if (!isLoading && collections.length === 0) return null;

  const scrollBy = (direction: 1 | -1) => {
    const el = scroller.current;
    if (!el) return;
    el.scrollBy({ left: direction * el.clientWidth * 0.8, behavior: "smooth" });
  };

  return (
    <section aria-labelledby="shop-by-collection" className="space-y-4">
      <div className="flex items-end justify-between gap-4">
        <h2
          id="shop-by-collection"
          className="font-serif text-2xl tracking-tight text-foreground md:text-3xl"
        >
          Shop by Collection
        </h2>

        <div className="hidden gap-2 md:flex">
          <ArrowButton label="Previous" onClick={() => scrollBy(-1)}>
            <ChevronLeft className="h-4 w-4" />
          </ArrowButton>
          <ArrowButton label="Next" onClick={() => scrollBy(1)}>
            <ChevronRight className="h-4 w-4" />
          </ArrowButton>
        </div>
      </div>

      <div
        ref={scroller}
        className="flex snap-x snap-mandatory gap-1 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {isLoading
          ? [...Array(6)].map((_, i) => (
              <div key={i} className={CARD}>
                <Skeleton className="aspect-2/3 w-full rounded-none" />
                <Skeleton className="mt-3 h-4 w-2/3" />
              </div>
            ))
          : collections.map((c: any) => (
              <Link
                key={c.id}
                href={`/products?categoryId=${c.id}`}
                className={`group block ${CARD}`}
              >
                <div className="relative aspect-2/3 w-full overflow-hidden bg-muted">
                  {c.image ? (
                    <Image
                      src={c.image}
                      alt={c.name}
                      fill
                      sizes="(min-width: 1280px) 19vw, (min-width: 1024px) 24vw, (min-width: 640px) 31vw, 44vw"
                      className="object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  ) : (
                    <span className="absolute inset-0 flex items-center justify-center p-4 text-center font-serif text-lg text-muted-foreground">
                      {c.name}
                    </span>
                  )}
                </div>
                <h3 className="mt-3 line-clamp-1 text-sm text-foreground underline-offset-4 group-hover:underline md:text-base">
                  {c.name}
                </h3>
              </Link>
            ))}
      </div>
    </section>
  );
}

function ArrowButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="flex h-9 w-9 items-center justify-center rounded-full border bg-background text-foreground transition-colors hover:bg-muted"
    >
      {children}
    </button>
  );
}
