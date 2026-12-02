"use client";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getErpSettings, updateErpSettings } from "@/services/erp.services";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useAccountOptions } from "../Erp/ErpSelects";
import { Panel } from "../Erp/ReportParts";

// Order payment methods as the shop stores them (Order.paymentMethod)
const METHODS = [
  { key: "COD", label: "Cash on delivery (online orders)" },
  { key: "BKASH", label: "bKash (online)" },
  { key: "SSLCOMMERZ", label: "SSLCommerz (card / online banking)" },
  { key: "CASH", label: "POS: Cash" },
  { key: "CARD", label: "POS: Card" },
  { key: "MFS", label: "POS: Mobile banking" },
  { key: "OTHER", label: "POS: Other" },
];
const DEFAULT = "__default__";

function SettingsForm({
  initial,
}: {
  initial: { staffAccess: "ALL" | "OWN"; paymentAccounts: Record<string, string> };
}) {
  const queryClient = useQueryClient();
  const { data: accounts = [] } = useAccountOptions();
  const [staffAccess, setStaffAccess] = useState(initial.staffAccess);
  const [map, setMap] = useState<Record<string, string>>(initial.paymentAccounts ?? {});
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      const paymentAccounts = Object.fromEntries(METHODS.map((m) => [m.key, map[m.key] || null]));
      const result = await updateErpSettings({ staffAccess, paymentAccounts });
      if (!result.success) return toast.error(result.message);
      toast.success("Settings saved");
      void queryClient.invalidateQueries({ queryKey: ["erp-settings"] });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <Panel title="Where order payments land">
        <p className="text-sm text-muted-foreground">
          When an order is marked paid (or a POS sale is made), the money is credited to the account mapped to its payment
          method. Refunds go out of the same account. Unmapped methods use the default account.
        </p>
        <div className="grid gap-3 md:grid-cols-2">
          {METHODS.map((m) => (
            <div key={m.key} className="space-y-1">
              <Label className="text-xs">{m.label}</Label>
              <Select value={map[m.key] || DEFAULT} onValueChange={(v) => setMap((prev) => ({ ...prev, [m.key]: v === DEFAULT ? "" : v }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={DEFAULT}>Default account</SelectItem>
                  {accounts.map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.name} ({a.accountNo})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ))}
        </div>
      </Panel>

      <Panel title="Staff data access">
        <p className="text-sm text-muted-foreground">
          With &quot;Own records only&quot;, staff accounts see only the purchases, expenses, payroll and attendance they
          created. Full admins always see everything.
        </p>
        <Select value={staffAccess} onValueChange={(v) => setStaffAccess(v as "ALL" | "OWN")}>
          <SelectTrigger className="w-64">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All records</SelectItem>
            <SelectItem value="OWN">Own records only</SelectItem>
          </SelectContent>
        </Select>
      </Panel>

      <div className="flex justify-end">
        <Button onClick={save} disabled={saving}>
          {saving && <Loader2 className="mr-2 size-4 animate-spin" />}
          Save Settings
        </Button>
      </div>
    </div>
  );
}

export default function AccountingSettings() {
  const { data, isLoading } = useQuery({ queryKey: ["erp-settings"], queryFn: getErpSettings });
  if (isLoading) return <Loader2 className="mx-auto size-8 animate-spin text-primary" />;
  if (!data?.success || !data.data) return <p className="text-muted-foreground">{data?.message || "Could not load settings."}</p>;
  return <SettingsForm initial={data.data} />;
}
