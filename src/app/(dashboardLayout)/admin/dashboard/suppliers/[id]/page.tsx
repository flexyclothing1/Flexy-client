import SupplierProfile from "@/components/modules/Admin/Supplier/SupplierProfile";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Supplier | Admin Dashboard",
  description: "Supplier profile, balance and ledger",
};

export default async function SupplierProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <div className="flex-1 p-4 md:p-8 pt-6">
      <SupplierProfile id={id} />
    </div>
  );
}
