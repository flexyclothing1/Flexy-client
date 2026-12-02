import HeroCarousel from "@/components/modules/Home/HeroCarousel";
import PromoStrip from "@/components/modules/Home/PromoStrip";
import ProductsBanner from "@/components/modules/Home/ProductsBanner";
import HighlightProductSlider from "@/components/modules/Home/HighlightProductSlider";
import HomeProducts from "@/components/modules/Home/HomeProducts";
import HomeCategorySections from "@/components/modules/Home/HomeCategorySections";
import Features from "@/components/modules/Home/Features";
// import MarketplaceStats from "@/components/modules/Home/MarketplaceStats";
import ClientLogos from "@/components/modules/Home/ClientLogos";
import Testimonials from "@/components/modules/Home/Testimonials";
import FaqSection from "@/components/modules/Home/FaqSection";
// import Newsletter from "@/components/modules/Home/Newsletter";
import FlashSale from "@/components/modules/Home/FlashSale";
import ShopByCollection from "@/components/modules/Home/ShopByCollection";
import JsonLd from "@/components/shared/JsonLd";
import { getSiteSettings } from "@/services/siteSetting.services";
import { SITE_NAME, SITE_URL, absoluteUrl } from "@/lib/site";
import type { Metadata } from "next";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: { url: "/" },
};

// Tells search engines who the shop is (name, logo, social pages) and lets
// Google show a search box for the site
async function HomeStructuredData() {
  const settings = await getSiteSettings()
    .then((res) => res.data)
    .catch(() => null);
  const sameAs = [settings?.facebook, settings?.instagram].filter(Boolean);

  return (
    <JsonLd
      data={[
        {
          "@context": "https://schema.org",
          "@type": "OnlineStore",
          name: settings?.siteName || SITE_NAME,
          url: SITE_URL,
          logo: settings?.logo || absoluteUrl("/mainlogo.jpeg"),
          ...(settings?.phone && { telephone: settings.phone }),
          ...(sameAs.length > 0 && { sameAs }),
        },
        {
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: settings?.siteName || SITE_NAME,
          url: SITE_URL,
          potentialAction: {
            "@type": "SearchAction",
            target: `${SITE_URL}/products?searchTerm={search_term_string}`,
            "query-input": "required name=search_term_string",
          },
        },
      ]}
    />
  );
}

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-background overflow-x-hidden">
      <HomeStructuredData />
      <HeroCarousel />
      <main className="w-full max-w-8xl mx-auto p-4 md:p-6 lg:p-8 space-y-6 md:space-y-8 lg:space-y-10">
        <ShopByCollection />
        <PromoStrip />
        <HighlightProductSlider highlight="NEW_ARRIVAL" title="New Arrivals" />
        <FlashSale />
        <HighlightProductSlider highlight="TOP_SELLING" title="Top Selling Products" />
        <HighlightProductSlider highlight="TRENDING" title="Trending Products" />
        <ProductsBanner />
        <HomeProducts />
        <HomeCategorySections />
        <Features />
        {/* <MarketplaceStats /> */}
        <ClientLogos />
        <Testimonials />
        <FaqSection />
        {/* <Newsletter /> */}
      </main>
    </div>
  );
}
