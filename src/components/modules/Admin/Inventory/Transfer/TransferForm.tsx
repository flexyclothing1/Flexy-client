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
import { createTransfer, getTransferById, updateTransfer } from "@/services/inventory.services";
import { IStockItem, ITransfer, TransferStatus } from "@/types/inventory.types";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Loader2, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import StockItemPicker from "../StockItemPicker";
import WarehouseSelect from "../WarehouseSelect";
import { formatTaka, itemLabel, toDateInput, todayInput, TRANSFER_STATUS } from "../inventoryUtils";

interface Line {
  productId: string;
  variantId: string | null;
  name: string;
  combination: string | null;
  code: string | null;
  available: number | null; // stock in the source when picked; null for saved lines
  qty: string;
  unitCost: string;
  taxRate: string;
}

const keyOf = (l: { productId: string; variantId: string | null }) => `${l.productId}:${l.variantId ?? ""}`;
const num = (v: string) => (v === "" || isNaN(Number(v)) ? 0 : Number(v));

const lineTotals = (l: Line) => {
  const subtotal = num(l.qty) * num(l.unitCost);
  const tax = Math.round(subtotal * num(l.taxRate)) / 100;
  return { tax, total: subtotal + tax };
};

const linesFrom = (transfer: ITransfer): Line[] =>
  (transfer.items ?? []).map((i) => ({
    productId: i.productId,
    variantId: i.variantId,
    name: i.product.name,
    combination: i.variant?.combination ?? null,
    code: i.variant?.sku ?? i.product.sku,
    available: null,
    qty: String(i.qty),
    unitCost: String(Number(i.netUnitCost)),
    taxRate: String(Number(i.taxRate)),
  }));

function TransferFormFields({ transfer }: { transfer?: ITransfer }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const isEdit = Boolean(transfer);

  const [date, setDate] = useState(transfer ? toDateInput(transfer.date) : todayInput());
  const [status, setStatus] = useState<TransferStatus>(transfer?.status ?? "COMPLETED");
  const [fromId, setFromId] = useState(transfer?.fromWarehouseId ?? "");
  const [toId, setToId] = useState(transfer?.toWarehouseId ?? "");
  const [shipping, setShipping] = useState(transfer ? String(Number(transfer.shippingCost)) : "0");
  const [note, setNote] = useState(transfer?.note ?? "");
  const [lines, setLines] = useState<Line[]>(transfer ? linesFrom(transfer) : []);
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
        available: item.qty,
        qty: "1",
        unitCost: String(item.cost ?? 0),
        taxRate: "0",
      },
    ]);

  const changeFrom = (id: string) => {
    if (id === fromId) return;
    if (lines.length > 0) toast.info("Source changed: pick the products again for the new warehouse.");
    setLines([]);
    setFromId(id);
    if (id === toId) setToId("");
  };

  const itemsTotal = lines.reduce((sum, l) => sum + lineTotals(l).total, 0);
  const grandTotal = itemsTotal + num(shipping);

  const handleSave = async () => {
    if (!fromId || !toId) return toast.error("Choose both warehouses");
    if (fromId === toId) return toast.error("Source and destination must be different");
    if (lines.length === 0) return toast.error("Add at least one product");
    const bad = lines.find((l) => !Number.isInteger(num(l.qty)) || num(l.qty) <= 0);
    if (bad) return toast.error(`Enter a whole quantity above 0 for ${itemLabel(bad)}`);
    const short = lines.find((l) => status !== "PENDING" && l.available !== null && num(l.qty) > l.available);
    if (short) return toast.error(`Only ${short.available} of ${itemLabel(short)} in the source warehouse`);

    const payload = {
      date,
      status,
      fromWarehouseId: fromId,
      toWarehouseId: toId,
      shippingCost: num(shipping),
      note: note.trim() || null,
      items: lines.map((l) => ({
        productId: l.productId,
        variantId: l.variantId,
        qty: num(l.qty),
        unitCost: num(l.unitCost),
        taxRate: num(l.taxRate),
      })),
    };

    setSaving(true);
    try {
      const result = transfer ? await updateTransfer(transfer.id, payload) : await createTransfer(payload);
      if (!result.success) {
        toast.error(result.message);
        return;
      }
      toast.success(transfer ? "Transfer updated" : `Transfer ${result.data?.referenceNo} saved`);
      void queryClient.invalidateQueries({ queryKey: ["transfers"] });
      void queryClient.invalidateQueries({ queryKey: ["warehouses"] });
      void queryClient.invalidateQueries({ queryKey: ["warehouse"] });
      router.push("/admin/dashboard/transfers");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 rounded-xl border bg-card p-5 shadow-sm md:grid-cols-4">
        <div className="space-y-1.5">
          <Label>Date</Label>
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label>From warehouse *</Label>
          <WarehouseSelect value={fromId} onChange={changeFrom} placeholder="Source" />
        </div>
        <div className="space-y-1.5">
          <Label className="flex items-center gap-1">
            <ArrowRight className="size-3.5" /> To warehouse *
          </Label>
          <WarehouseSelect value={toId} onChange={setToId} placeholder="Destination" excludeId={fromId} />
        </div>
        <div className="space-y-1.5">
          <Label>Status</Label>
          <Select value={status} onValueChange={(v) => setStatus(v as TransferStatus)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(TRANSFER_STATUS) as TransferStatus[]).map((s) => (
                <SelectItem key={s} value={s}>
                  {TRANSFER_STATUS[s].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">{TRANSFER_STATUS[status].hint}</p>
        </div>
      </div>

      <div className="space-y-4 rounded-xl border bg-card p-5 shadow-sm">
        <div className="space-y-1.5">
          <Label>Add products</Label>
          <StockItemPicker
            warehouseId={fromId}
            inStockOnly
            onPick={addItem}
            excludeKeys={lines.map(keyOf)}
            placeholder="Search products in the source warehouse..."
          />
        </div>

        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="bg-muted/50 text-left text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-3 py-2">Product</th>
                <th className="w-24 px-3 py-2">Qty</th>
                <th className="w-32 px-3 py-2">Unit cost</th>
                <th className="w-24 px-3 py-2">Tax %</th>
                <th className="w-28 px-3 py-2 text-right">Tax</th>
                <th className="w-32 px-3 py-2 text-right">Total</th>
                <th className="w-10 px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              {lines.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-3 py-8 text-center text-muted-foreground">
                    No products yet. Search above to add them.
                  </td>
                </tr>
              ) : (
                lines.map((line, index) => {
                  const { tax, total } = lineTotals(line);
                  const over = line.available !== null && num(line.qty) > line.available;
                  return (
                    <tr key={keyOf(line)} className="border-t">
                      <td className="px-3 py-2">
                        <p className="font-medium">{itemLabel(line)}</p>
                        <p className="text-xs text-muted-foreground">
                          <span className="font-mono">{line.code || "No SKU"}</span>
                          {line.available !== null && ` · ${line.available} in source`}
                        </p>
                      </td>
                      <td className="px-3 py-2">
                        <Input
                          type="number"
                          min="1"
                          step="1"
                          value={line.qty}
                          onChange={(e) => updateLine(index, { qty: e.target.value })}
                          className={cn("h-9", over && "border-destructive")}
                        />
                      </td>
                      <td className="px-3 py-2">
                        <Input
                          type="number"
                          min="0"
                          step="any"
                          value={line.unitCost}
                          onChange={(e) => updateLine(index, { unitCost: e.target.value })}
                          className="h-9"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <Input
                          type="number"
                          min="0"
                          max="100"
                          step="any"
                          value={line.taxRate}
                          onChange={(e) => updateLine(index, { taxRate: e.target.value })}
                          className="h-9"
                        />
                      </td>
                      <td className="px-3 py-2 text-right">{formatTaka(tax)}</td>
                      <td className="px-3 py-2 text-right font-semibold">{formatTaka(total)}</td>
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

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Note</Label>
            <Textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional" />
          </div>
          <div className="space-y-2 rounded-lg border bg-muted/30 p-4 text-sm">
            <div className="flex justify-between">
              <span>Items ({lines.length})</span>
              <span>{formatTaka(itemsTotal)}</span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span>Shipping cost</span>
              <Input
                type="number"
                min="0"
                step="any"
                value={shipping}
                onChange={(e) => setShipping(e.target.value)}
                className="h-8 w-32 text-right"
              />
            </div>
            <div className="flex justify-between border-t pt-2 text-base font-bold">
              <span>Grand total</span>
              <span>{formatTaka(grandTotal)}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex justify-end gap-2">
        <Button asChild variant="outline" disabled={saving}>
          <Link href="/admin/dashboard/transfers">Cancel</Link>
        </Button>
        <Button onClick={handleSave} disabled={saving}>
          {saving && <Loader2 className="mr-2 size-4 animate-spin" />}
          {isEdit ? "Save Changes" : "Save Transfer"}
        </Button>
      </div>
    </div>
  );
}

// Loads the transfer for edit mode, then renders the form with it
export default function TransferForm({ id }: { id?: string }) {
  const { data, isLoading } = useQuery({
    queryKey: ["transfers", "detail", id],
    queryFn: () => getTransferById(id!),
    enabled: Boolean(id),
  });

  if (!id) return <TransferFormFields />;
  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    );
  }
  if (!data?.success || !data.data) {
    return <p className="text-muted-foreground">{data?.message || "Transfer not found."}</p>;
  }
  return <TransferFormFields transfer={data.data} />;
}
