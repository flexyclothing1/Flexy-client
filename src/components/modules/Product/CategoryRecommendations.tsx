"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import { getAllProducts } from "@/services/public.services";
import { IProduct } from "@/components/modules/Admin/Product/productColumns";
import { Skeleton } from "@/components/ui/skeleton";
import SectionTitle from "@/components/shared/SectionTitle";
import ProductCard from "@/components/modules/Home/ProductCard";

const SHOWN = 4;

// "You Might Also Like" under the product page: other products from the same
// category, in the same card and grid as the homepage.
export default function CategoryRecommendations({
  categoryId,
  currentProductId,
}: {
  categoryId: string;
  currentProductId: string;
}) {
  const { data, isLoading } = useQuery({
    queryKey: ["products", "related", categoryId],
    queryFn: () => getAllProducts({ categoryId, limit: String(SHOWN + 1), view: "card" }),
    staleTime: 10 * 60 * 1000,
    enabled: !!categoryId,
  });

  const products = ((data?.data || []) as IProduct[])
    .filter((p) => p.id !== currentProductId)
    .slice(0, SHOWN);

  if (!isLoading && products.length === 0) return null;

  return (
    <section aria-label="Related products" className="mt-12 mb-8">
      <div className="mb-6 flex items-center justify-between gap-4">
        <SectionTitle title="You Might Also Like" />
        <Link
          href={`/products?categoryId=${categoryId}`}
          className="flex shrink-0 items-center gap-1.5 text-sm font-semibold text-foreground transition-colors hover:text-primary"
        >
          More Products <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-6 lg:grid-cols-4">
        {isLoading
          ? [...Array(SHOWN)].map((_, i) => (
              <div key={i} className={i === 3 ? "space-y-3 md:hidden lg:block" : "space-y-3"}>
                <Skeleton className="aspect-2/3 w-full rounded-none" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/3" />
              </div>
            ))
          : products.map((product) => <ProductCard key={product.id} product={product} />)}
      </div>
    </section>
  );
}
