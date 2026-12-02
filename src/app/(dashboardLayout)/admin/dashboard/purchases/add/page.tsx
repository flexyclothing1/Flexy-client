import PurchaseForm from "@/components/modules/Admin/Purchase/PurchaseForm";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "New Purchase | Admin Dashboard",
};

export default function PurchasesAddPage() {
  return (
    <div className="flex-1 space-y-4 p-4 pt-6 md:p-8">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">New Purchase</h2>
        <p className="mt-1 text-sm text-muted-foreground">Ordered and Pending move no stock; Partial adds the received quantity; Received adds everything.</p>
      </div>
      <PurchaseForm />
    </div>
  );
}
