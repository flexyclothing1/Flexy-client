import { PurchaseReturnDetail } from "@/components/modules/Admin/Purchase/PurchaseDetail";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Purchase Return | Admin Dashboard",
};

export default async function PurchaseReturnsDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <div className="flex-1 space-y-4 p-4 pt-6 md:p-8">
      <PurchaseReturnDetail id={id} />
    </div>
  );
}
