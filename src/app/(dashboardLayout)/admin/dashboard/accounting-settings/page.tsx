import AccountingSettings from "@/components/modules/Admin/Accounting/AccountingSettings";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Accounting Settings | Admin Dashboard",
};

export default function AccountingSettingsPage() {
  return (
    <div className="flex-1 space-y-4 p-4 pt-6 md:p-8">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Accounting Settings</h2>
        <p className="mt-1 text-sm text-muted-foreground">Where order payments land, and what staff may see.</p>
      </div>
      <AccountingSettings />
    </div>
  );
}
