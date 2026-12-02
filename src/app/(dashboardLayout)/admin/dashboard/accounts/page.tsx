import AccountsManager from "@/components/modules/Admin/Accounting/AccountsManager";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Money Accounts | Admin Dashboard",
};

export default function AccountsPage() {
  return (
    <div className="flex-1 space-y-4 p-4 pt-6 md:p-8">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Money Accounts</h2>
        <p className="mt-1 text-sm text-muted-foreground">Cash drawers, bank accounts and wallets. The first account is the default.</p>
      </div>
      <AccountsManager />
    </div>
  );
}
