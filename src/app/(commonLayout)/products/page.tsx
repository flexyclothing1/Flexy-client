import ProductListing from "@/components/modules/Product/ProductListing";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Shop All Clothing Online in Bangladesh | Flexy",
  description:
    "Browse Flexy's full collection of clothing for men, women and kids: coats, jeans, t-shirts, dresses and more, with cash on delivery across Bangladesh.",
  // Filtered and sorted views (?categoryId=, ?sortBy=, ?page=) all point here
  alternates: { canonical: "/products" },
  openGraph: { url: "/products" },
};

export default function ProductsPage() {
  return (
    <div className="min-h-screen bg-slate-50/50 dark:bg-slate-950 transition-colors duration-300">
      <ProductListing />
    </div>
  );
}
