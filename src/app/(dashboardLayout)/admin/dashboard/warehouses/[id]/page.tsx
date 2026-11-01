import WarehouseDetail from "@/components/modules/Admin/Inventory/Warehouse/WarehouseDetail";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Warehouse | Admin Dashboard",
  description: "Stock held in one warehouse",
};

export default async function WarehouseDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return (
    <div className="flex-1 p-4 md:p-8 pt-6">
      <WarehouseDetail id={id} />
    </div>
  );
}
