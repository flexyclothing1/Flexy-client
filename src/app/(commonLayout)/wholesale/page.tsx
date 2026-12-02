import { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSiteSettings } from "@/services/siteSetting.services";
import WholesaleLanding from "./_components/WholesaleLanding";
import { WHOLESALE_PAGE_ENABLED } from "./_components/wholesaleOptions";

export const metadata: Metadata = {
  title: "Wholesale Shoes in Bangladesh | Flexy",
  description:
    "Buy shoes in bulk for your shop, online store or company. Send a wholesale request and the Flexy team will call you with a quotation.",
};

export default async function WholesalePage() {
  if (!WHOLESALE_PAGE_ENABLED) notFound();
  const siteSettings = (await getSiteSettings()).data;
  return <WholesaleLanding phone={siteSettings?.phone ?? null} />;
}
