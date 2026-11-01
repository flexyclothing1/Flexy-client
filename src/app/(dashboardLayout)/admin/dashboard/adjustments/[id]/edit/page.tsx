import AdjustmentForm from "@/components/modules/Admin/Inventory/Adjustment/AdjustmentForm";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Edit Adjustment | Admin Dashboard",
  description: "Change a stock adjustment",
};

export default async function EditAdjustmentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Edit Adjustment</h2>
        <p className="text-muted-foreground text-sm mt-1">
          Saving undoes the old stock changes and applies the new lines.
        </p>
      </div>
      <AdjustmentForm id={id} />
    </div>
  );
}
