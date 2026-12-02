import PurchaseDetail from "@/components/modules/Admin/Purchase/PurchaseDetail";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Purchase | Admin Dashboard",
};

export default async function PurchasesDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <div className="flex-1 space-y-4 p-4 pt-6 md:p-8">
      <PurchaseDetail id={id} />
    </div>
  );
}
