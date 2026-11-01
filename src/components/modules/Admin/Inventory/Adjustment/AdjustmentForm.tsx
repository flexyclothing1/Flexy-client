"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  createAdjustment,
  getAdjustmentById,
  getStockCountDifferences,
  updateAdjustment,
} from "@/services/inventory.services";
import { AdjustmentAction, IAdjustment, IStockCountDifferences, IStockItem } from "@/types/inventory.types";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ClipboardCheck, Loader2, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import StockItemPicker from "../StockItemPicker";
import WarehouseSelect from "../WarehouseSelect";
import { itemLabel, toDateInput, todayInput } from "../inventoryUtils";

interface Line {
  productId: string;
  variantId: string | null;
  name: string;
  combination: string | null;
  code: string | null;
  current: number | null; // stock in the warehouse when picked; null for saved lines
  qty: string;
  action: AdjustmentAction;
}

const keyOf = (l: { productId: string; variantId: string | null }) => `${l.productId}:${l.variantId ?? ""}`;
const num = (v: string) => (v === "" || isNaN(Number(v)) ? 0 : Number(v));

function AdjustmentFormFields({
  adjustment,
  fromCount,
}: {
  adjustment?: IAdjustment;
  fromCount?: IStockCountDifferences;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const isEdit = Boolean(adjustment);
  const stockCount = fromCount?.stockCount;

  const [date, setDate] = useState(adjustment ? toDateInput(adjustment.date) : todayInput());
  const [warehouseId, setWarehouseId] = useState(adjustment?.warehouseId ?? stockCount?.warehouse.id ?? "");
  const [note, setNote] = useState(adjustment?.note ?? (stockCount ? `From stock count ${stockCount.referenceNo}` : ""));
  const [lines, setLines] = useState<Line[]>(() => {
    if (adjustment) {
      return (adjustment.items ?? []).map((i) => ({
        productId: i.productId,
        variantId: i.variantId,
        name: i.product.name,
        combination: i.variant?.combination ?? null,
        code: i.variant?.sku ?? i.product.sku,
        current: null,
        qty: String(i.qty),
        action: i.action,
      }));
    }
    // Stock count: counted more -> add, counted less -> subtract
    return (fromCount?.rows ?? []).map((r) => ({
      productId: r.productId,
      variantId: r.variantId,
      name: r.name,
      combination: r.variant,
      code: r.code,
      current: r.expected,
      qty: String(Math.abs(r.difference)),
      action: r.difference > 0 ? "ADD" : "SUBTRACT",
    }));
  });
  const [saving, setSaving] = useState(false);

  const updateLine = (index: number, patch: Partial<Line>) =>
    setLines((prev) => prev.map((l, i) => (i === index ? { ...l, ...patch } : l)));

  const addItem = (item: IStockItem) =>
    setLines((prev) => [
      ...prev,
      {
        productId: item.productId,
        variantId: item.variantId,
        name: item.name,
        combination: item.combination,
        code: item.code,
        current: item.qty,
        qty: "1",
        action: "ADD",
      },
    ]);

  const changeWarehouse = (id: string) => {
    if (id === warehouseId) return;
    if (lines.length > 0) toast.info("Warehouse changed: check the lines again.");
    setLines((prev) => prev.map((l) => ({ ...l, current: null })));
    setWarehouseId(id);
  };

  const handleSave = async () => {
    if (!warehouseId) return toast.error("Choose a warehouse");
    if (lines.length === 0) return toast.error("Add at least one product");
    const bad = lines.find((l) => !Number.isInteger(num(l.qty)) || num(l.qty) <= 0);
    if (bad) return toast.error(`Enter a whole quantity above 0 for ${itemLabel(bad)}`);

    const payload = {
      date,
      warehouseId,
      note: note.trim() || null,
      ...(!isEdit && stockCount && { stockCountId: stockCount.id }),
      items: lines.map((l) => ({ productId: l.productId, variantId: l.variantId, qty: num(l.qty), action: l.action })),
    };

    setSaving(true);
    try {
      const result = adjustment ? await updateAdjustment(adjustment.id, payload) : await createAdjustment(payload);
      if (!result.success) {
        toast.error(result.message);
        return;
      }
      toast.success(adjustment ? "Adjustment updated" : `Adjustment ${result.data?.referenceNo} saved`);
      void queryClient.invalidateQueries({ queryKey: ["adjustments"] });
      void queryClient.invalidateQueries({ queryKey: ["stock-counts"] });
      void queryClient.invalidateQueries({ queryKey: ["warehouses"] });
      void queryClient.invalidateQueries({ queryKey: ["warehouse"] });
      router.push("/admin/dashboard/adjustments");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {stockCount && (
        <div className="flex items-center gap-2 rounded-xl border border-primary/30 bg-primary/5 p-3 text-sm">
          <ClipboardCheck className="size-4 text-primary" />
          Fixing the differences found by stock count <b>{stockCount.referenceNo}</b>. Saving marks the count as adjusted.
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 rounded-xl border bg-card p-5 shadow-sm md:grid-cols-3">
        <div className="space-y-1.5">
          <Label>Date</Label>
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div className="space-y-1.5 md:col-span-2">
          <Label>Warehouse *</Label>
          <WarehouseSelect
            value={warehouseId}
            onChange={changeWarehouse}
            disabled={Boolean(stockCount) || Boolean(adjustment?.stockCountId)}
          />
        </div>
      </div>

      <div className="space-y-4 rounded-xl border bg-card p-5 shadow-sm">
        <div className="space-y-1.5">
          <Label>Add products</Label>
          <StockItemPicker warehouseId={warehouseId} onPick={addItem} excludeKeys={lines.map(keyOf)} />
        </div>

        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full min-w-[620px] text-sm">
            <thead className="bg-muted/50 text-left text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-3 py-2">Product</th>
                <th className="w-40 px-3 py-2">Action</th>
                <th className="w-28 px-3 py-2">Qty</th>
                <th className="w-32 px-3 py-2 text-right">After</th>
                <th className="w-10 px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              {lines.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-3 py-8 text-center text-muted-foreground">
                    No products yet. Search above to add them.
                  </td>
                </tr>
              ) : (
                lines.map((line, index) => {
                  const after =
                    line.current === null ? null : line.current + (line.action === "ADD" ? 1 : -1) * num(line.qty);
                  return (
                    <tr key={keyOf(line)} className="border-t">
                      <td className="px-3 py-2">
                        <p className="font-medium">{itemLabel(line)}</p>
                        <p className="text-xs text-muted-foreground">
                          <span className="font-mono">{line.code || "No SKU"}</span>
                          {line.current !== null && ` · ${line.current} now`}
                        </p>
                      </td>
                      <td className="px-3 py-2">
                        <Select value={line.action} onValueChange={(v) => updateLine(index, { action: v as AdjustmentAction })}>
                          <SelectTrigger className="h-9">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="ADD">+ Add</SelectItem>
                            <SelectItem value="SUBTRACT">− Subtract</SelectItem>
                          </SelectContent>
                        </Select>
                      </td>
                      <td className="px-3 py-2">
                        <Input
                          type="number"
                          min="1"
                          step="1"
                          value={line.qty}
                          onChange={(e) => updateLine(index, { qty: e.target.value })}
                          className="h-9"
                        />
                      </td>
                      <td className={cn("px-3 py-2 text-right font-semibold", after !== null && after < 0 && "text-destructive")}>
                        {after === null ? "—" : after}
                      </td>
                      <td className="px-3 py-2">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-8 text-destructive"
                          onClick={() => setLines((prev) => prev.filter((_, i) => i !== index))}
                          aria-label="Remove line"
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="space-y-1.5">
          <Label>Note / reason</Label>
          <Textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Damaged in storage" />
        </div>
      </div>

      <div className="flex justify-end gap-2">
        <Button asChild variant="outline" disabled={saving}>
          <Link href="/admin/dashboard/adjustments">Cancel</Link>
        </Button>
        <Button onClick={handleSave} disabled={saving}>
          {saving && <Loader2 className="mr-2 size-4 animate-spin" />}
          {isEdit ? "Save Changes" : "Save Adjustment"}
        </Button>
      </div>
    </div>
  );
}

const Spinner = () => (
  <div className="flex h-64 items-center justify-center">
    <Loader2 className="size-8 animate-spin text-primary" />
  </div>
);

// id = edit an adjustment; stockCountId = new adjustment prefilled from a count
export default function AdjustmentForm({ id, stockCountId }: { id?: string; stockCountId?: string }) {
  const adjustmentQuery = useQuery({
    queryKey: ["adjustments", "detail", id],
    queryFn: () => getAdjustmentById(id!),
    enabled: Boolean(id),
  });
  const countQuery = useQuery({
    queryKey: ["stock-counts", "differences", stockCountId],
    queryFn: () => getStockCountDifferences(stockCountId!),
    enabled: Boolean(stockCountId) && !id,
  });

  if (id) {
    if (adjustmentQuery.isLoading) return <Spinner />;
    const result = adjustmentQuery.data;
    if (!result?.success || !result.data) return <p className="text-muted-foreground">{result?.message || "Adjustment not found."}</p>;
    return <AdjustmentFormFields adjustment={result.data} />;
  }
  if (stockCountId) {
    if (countQuery.isLoading) return <Spinner />;
    const result = countQuery.data;
    if (!result?.success || !result.data) return <p className="text-muted-foreground">{result?.message || "Stock count not found."}</p>;
    if (result.data.stockCount?.isAdjusted) {
      return <p className="text-muted-foreground">This stock count has already been adjusted.</p>;
    }
    return <AdjustmentFormFields fromCount={result.data} />;
  }
  return <AdjustmentFormFields />;
}
