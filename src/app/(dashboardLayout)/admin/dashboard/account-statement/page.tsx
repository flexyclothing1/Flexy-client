import { AccountStatement } from "@/components/modules/Admin/Accounting/AccountReports";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Account Statement | Admin Dashboard",
};

export default function AccountStatementPage() {
  return (
    <div className="flex-1 space-y-4 p-4 pt-6 md:p-8">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Account Statement</h2>
        <p className="mt-1 text-sm text-muted-foreground">Every transaction of one account with a running balance.</p>
      </div>
      <AccountStatement />
    </div>
  );
}
