"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { getStockMovements } from "@/services/inventory.services";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { History, Loader2, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import StockItemPicker from "./StockItemPicker";
import WarehouseSelect, { useWarehouseOptions } from "./WarehouseSelect";
import { itemLabel, MOVE_TYPE_LABEL, SOURCE_LABEL } from "./inventoryUtils";

// Stock card: every movement of one product / variant with a running balance.
// Filters live in the URL so a row elsewhere can link straight here.
export default function StockMovementReport() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { data: warehouses = [] } = useWarehouseOptions();

  const params = Object.fromEntries(searchParams.entries());
  const [from, setFrom] = useState(params.from ?? "");
  const [to, setTo] = useState(params.to ?? "");

  const setParams = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams.toString());
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    router.replace(`${pathname}?${next.toString()}`);
  };

  const { data, isFetching } = useQuery({
    queryKey: ["stock-movements", searchParams.toString()],
    queryFn: () => getStockMovements(params),
    enabled: Boolean(params.productId),
  });
  const report = data?.data;

  // The picker searches every product; any warehouse id works for that
  const pickerWarehouseId = params.warehouseId || warehouses[0]?.id || "";

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 rounded-xl border bg-card p-4 shadow-sm lg:grid-cols-4">
        <div className="space-y-1.5 lg:col-span-2">
          <Label>Product *</Label>
          {params.productId && report ? (
            <div className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm">
              <span className="font-medium">
                {itemLabel({ name: report.product.name, combination: report.product.variant })}
                {!params.variantId && " · all variants"}
              </span>
              <Button
                variant="ghost"
                size="icon"
                className="size-7"
                onClick={() => setParams({ productId: null, variantId: null })}
                aria-label="Change product"
              >
                <X className="size-4" />
              </Button>
            </div>
          ) : (
            <StockItemPicker
              warehouseId={pickerWarehouseId}
              onPick={(item) => setParams({ productId: item.productId, variantId: item.variantId })}
            />
          )}
        </div>
        <div className="space-y-1.5">
          <Label>Warehouse</Label>
          <WarehouseSelect value={params.warehouseId ?? ""} onChange={(id) => setParams({ warehouseId: id || null })} allowAll />
        </div>
        <div className="space-y-1.5">
          <Label>Date range</Label>
          <div className="flex gap-2">
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-9" />
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-9" />
          </div>
          <div className="flex gap-2">
            <Button size="sm" className="h-8" onClick={() => setParams({ from: from || null, to: to || null })}>
              Apply
            </Button>
            {(params.from || params.to) && (
              <Button
                size="sm"
                variant="ghost"
                className="h-8"
                onClick={() => {
                  setFrom("");
                  setTo("");
                  setParams({ from: null, to: null });
                }}
              >
                Clear
              </Button>
            )}
          </div>
        </div>
      </div>

      {!params.productId ? (
        <div className="flex h-48 flex-col items-center justify-center gap-2 rounded-xl border border-dashed text-center">
          <History className="size-6 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Choose a product to see every stock movement and its running balance.</p>
        </div>
      ) : isFetching && !report ? (
        <div className="flex h-48 items-center justify-center">
          <Loader2 className="size-6 animate-spin text-primary" />
        </div>
      ) : !data?.success || !report ? (
        <p className="text-sm text-muted-foreground">{data?.message || "Could not load movements."}</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border bg-card shadow-sm">
          {report.truncated && (
            <p className="border-b bg-amber-500/10 px-4 py-2 text-xs text-amber-700">
              Showing the first 2,000 movements. Narrow the date range to see the rest.
            </p>
          )}
          <table className="w-full min-w-[760px] text-sm">
            <thead className="bg-muted/50 text-left text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-3 py-2">Date</th>
                <th className="px-3 py-2">Movement</th>
                <th className="px-3 py-2">Document</th>
                <th className="px-3 py-2">Warehouse</th>
                {!params.variantId && <th className="px-3 py-2">Variant</th>}
                <th className="px-3 py-2 text-right">In / Out</th>
                <th className="px-3 py-2 text-right">Balance</th>
              </tr>
            </thead>
            <tbody>
              <tr className="bg-muted/30">
                <td colSpan={params.variantId ? 5 : 6} className="px-3 py-2 font-medium">
                  Opening balance{params.from ? ` before ${params.from}` : ""}
                </td>
                <td className="px-3 py-2 text-right font-semibold">{report.opening}</td>
              </tr>
              {report.rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-3 py-8 text-center text-muted-foreground">
                    No movements in this period.
                  </td>
                </tr>
              ) : (
                report.rows.map((m) => (
                  <tr key={m.id} className="border-t">
                    <td className="whitespace-nowrap px-3 py-2 text-xs">{format(new Date(m.date), "MMM d, yyyy h:mm a")}</td>
                    <td className="px-3 py-2">{MOVE_TYPE_LABEL[m.type]}</td>
                    <td className="px-3 py-2 text-xs">
                      <span className="text-muted-foreground">{SOURCE_LABEL[m.sourceType] ?? m.sourceType}</span>
                      {m.reference && <span className="ml-1 font-mono font-semibold">{m.reference}</span>}
                      {m.note && <p className="text-muted-foreground">{m.note}</p>}
                    </td>
                    <td className="px-3 py-2">{m.warehouse}</td>
                    {!params.variantId && <td className="px-3 py-2 text-xs">{m.combination ?? "—"}</td>}
                    <td className={cn("px-3 py-2 text-right font-semibold", m.qty > 0 ? "text-green-600" : "text-red-600")}>
                      {m.qty > 0 ? `+${m.qty}` : m.qty}
                    </td>
                    <td className="px-3 py-2 text-right font-semibold">{m.balance}</td>
                  </tr>
                ))
              )}
              <tr className="border-t bg-muted/30">
                <td colSpan={params.variantId ? 5 : 6} className="px-3 py-2 font-bold">Closing balance</td>
                <td className="px-3 py-2 text-right font-bold">{report.closing}</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
