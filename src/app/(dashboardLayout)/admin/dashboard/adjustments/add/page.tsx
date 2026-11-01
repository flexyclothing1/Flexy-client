import AdjustmentForm from "@/components/modules/Admin/Inventory/Adjustment/AdjustmentForm";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "New Adjustment | Admin Dashboard",
  description: "Correct stock quantities in a warehouse",
};

// ?stockCountId= prefills the lines from a stock count's differences
export default async function AddAdjustmentPage({
  searchParams,
}: {
  searchParams: Promise<{ stockCountId?: string }>;
}) {
  const { stockCountId } = await searchParams;

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <h2 className="text-3xl font-bold tracking-tight">New Adjustment</h2>
      <AdjustmentForm stockCountId={stockCountId} />
    </div>
  );
}
