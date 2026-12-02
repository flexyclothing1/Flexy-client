"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { createPurchaseReturn, getPurchaseById, getPurchaseReturnById, updatePurchaseReturn } from "@/services/erp.services";
import { IPurchase, IPurchaseReturn, RefundMode } from "@/types/erp.types";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { AccountSelect, SupplierSelect, useDefaultAccountId } from "../Erp/ErpSelects";
import { calcPurchaseTotals, formatTaka, n, toDateInput, todayInput } from "../Erp/erpUtils";
import WarehouseSelect from "../Inventory/WarehouseSelect";
import {
  computeLine,
  DocLine,
  lineKey,
  linesFromItems,
  linesToPayload,
  newLine,
  PurchaseLinesTable,
  PurchaseProductPicker,
  validateLines,
} from "./PurchaseLines";

function ReturnFormFields({ ret, purchase }: { ret?: IPurchaseReturn; purchase?: IPurchase }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const defaultAccountId = useDefaultAccountId();
  const [date, setDate] = useState(ret ? toDateInput(ret.date) : todayInput());
  const [supplierId, setSupplierId] = useState(ret?.supplierId ?? purchase?.supplierId ?? "");
  const [supplierLabel, setSupplierLabel] = useState<string | null>(
    ret?.supplier?.companyName ?? purchase?.supplier?.companyName ?? null,
  );
  const purchaseId = ret?.purchaseId ?? purchase?.id ?? null;
  const purchaseRef = ret?.purchase?.referenceNo ?? purchase?.referenceNo ?? null;
  const [warehouseId, setWarehouseId] = useState(ret?.warehouseId ?? purchase?.warehouseId ?? "");
  const [refundMode, setRefundMode] = useState<RefundMode>(ret?.refundMode ?? "CASH");
  const [accountId, setAccountId] = useState(ret?.accountId ?? "");
  const [orderTaxRate, setOrderTaxRate] = useState(ret ? String(n(ret.orderTaxRate)) : "0");
  const [returnNote, setReturnNote] = useState(ret?.returnNote ?? "");
  const [staffNote, setStaffNote] = useState(ret?.staffNote ?? "");
  const [lines, setLines] = useState<DocLine[]>(() => {
    if (ret?.items) return linesFromItems(ret.items);
    // From a purchase: every received line, at its purchase price
    if (purchase?.items) {
      return linesFromItems(purchase.items.filter((i) => i.received > 0)).map((l, idx) => ({
        ...l,
        qty: String(purchase.items!.filter((i) => i.received > 0)[idx].received),
      }));
    }
    return [];
  });
  const [saving, setSaving] = useState(false);

  const computed = lines.map((l) => ({ ...computeLine(l), qty: n(l.qty), discount: n(l.discount) }));
  const totals = calcPurchaseTotals(computed, { orderTaxRate: n(orderTaxRate), orderDiscount: 0, shippingCost: 0 });

  const save = async () => {
    if (!warehouseId) return toast.error("Choose the warehouse the goods leave from");
    if (refundMode === "ADJUST_DUE" && !supplierId) return toast.error("Choose a supplier to adjust against their due");
    const problem = validateLines(lines, false);
    if (problem) return toast.error(problem);

    const payload = {
      date,
      purchaseId,
      supplierId: supplierId || null,
      warehouseId,
      refundMode,
      accountId: refundMode === "CASH" ? accountId || defaultAccountId || null : null,
      orderTaxRate: n(orderTaxRate),
      returnNote: returnNote.trim() || null,
      staffNote: staffNote.trim() || null,
      items: linesToPayload(lines, false, false),
    };

    setSaving(true);
    try {
      if (ret) {
        const result = await updatePurchaseReturn(ret.id, payload);
        if (!result.success || !result.data) return toast.error(result.message);
        toast.success("Return updated");
        router.push(`/admin/dashboard/purchase-returns/${ret.id}`);
      } else {
        const result = await createPurchaseReturn(payload);
        if (!result.success || !result.data) return toast.error(result.message);
        toast.success(`Return ${result.data.purchaseReturn.referenceNo} saved`);
        if (result.data.warning) toast.warning(result.data.warning);
        router.push(`/admin/dashboard/purchase-returns/${result.data.purchaseReturn.id}`);
      }
      void queryClient.invalidateQueries({ queryKey: ["purchase-returns"] });
      void queryClient.invalidateQueries({ queryKey: ["purchases"] });
      void queryClient.invalidateQueries({ queryKey: ["accounts"] });
      void queryClient.invalidateQueries({ queryKey: ["supplier"] });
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
          <Label>Supplier</Label>
          <SupplierSelect
            value={supplierId}
            label={supplierLabel}
            onChange={(id, label) => {
              setSupplierId(id);
              setSupplierLabel(label);
            }}
          />
          {purchaseRef && <p className="text-xs text-muted-foreground">Returning items of {purchaseRef}</p>}
        </div>
        <div className="space-y-1.5">
          <Label>Warehouse *</Label>
          <WarehouseSelect value={warehouseId} onChange={setWarehouseId} />
        </div>
        <div className="space-y-1.5">
          <Label>Refund</Label>
          <Select value={refundMode} onValueChange={(v) => setRefundMode(v as RefundMode)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="CASH">Supplier pays back (cash / bank)</SelectItem>
              <SelectItem value="ADJUST_DUE">Adjust against supplier due</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {refundMode === "CASH" && (
          <div className="space-y-1.5 md:col-span-2">
            <Label>Refund received into</Label>
            <AccountSelect value={accountId || defaultAccountId} onChange={setAccountId} />
          </div>
        )}
      </div>

      <div className="space-y-4 rounded-xl border bg-card p-5 shadow-sm">
        <div className="space-y-1.5">
          <Label>Add products</Label>
          <PurchaseProductPicker
            warehouseId={warehouseId}
            excludeKeys={lines.map(lineKey)}
            onPick={(item) => setLines((prev) => [...prev, newLine(item)])}
          />
        </div>
        <PurchaseLinesTable lines={lines} setLines={setLines} showReceived={false} showExpiry={false} stockLimit />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Return note (for the supplier)</Label>
              <Textarea rows={2} value={returnNote} onChange={(e) => setReturnNote(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Staff note (internal)</Label>
              <Textarea rows={2} value={staffNote} onChange={(e) => setStaffNote(e.target.value)} />
            </div>
          </div>
          <div className="space-y-2 rounded-lg border bg-muted/30 p-4 text-sm">
            <div className="flex justify-between">
              <span>
                Items ({lines.length}, {totals.totalQty} pcs)
              </span>
              <span>{formatTaka(totals.totalCost)}</span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span>Order tax %</span>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">{formatTaka(totals.orderTax)}</span>
                <Input type="number" min="0" step="any" value={orderTaxRate} onChange={(e) => setOrderTaxRate(e.target.value)} className="h-8 w-28 text-right" />
              </div>
            </div>
            <div className="flex justify-between border-t pt-2 text-base font-bold">
              <span>Grand total</span>
              <span>{formatTaka(totals.grandTotal)}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex justify-end gap-2">
        <Button asChild variant="outline" disabled={saving}>
          <Link href="/admin/dashboard/purchase-returns">Cancel</Link>
        </Button>
        <Button onClick={save} disabled={saving}>
          {saving && <Loader2 className="mr-2 size-4 animate-spin" />}
          {ret ? "Save Changes" : "Save Return"}
        </Button>
      </div>
    </div>
  );
}

export default function PurchaseReturnForm({ id, purchaseId }: { id?: string; purchaseId?: string }) {
  const retQuery = useQuery({
    queryKey: ["purchase-returns", "detail", id],
    queryFn: () => getPurchaseReturnById(id!),
    enabled: Boolean(id),
  });
  const purchaseQuery = useQuery({
    queryKey: ["purchases", "detail", purchaseId],
    queryFn: () => getPurchaseById(purchaseId!),
    enabled: Boolean(purchaseId) && !id,
  });

  if (id) {
    if (retQuery.isLoading) return <Loader2 className="mx-auto mt-16 size-8 animate-spin text-primary" />;
    if (!retQuery.data?.success || !retQuery.data.data) return <p className="text-muted-foreground">{retQuery.data?.message || "Return not found."}</p>;
    return <ReturnFormFields ret={retQuery.data.data} />;
  }
  if (purchaseId) {
    if (purchaseQuery.isLoading) return <Loader2 className="mx-auto mt-16 size-8 animate-spin text-primary" />;
    return <ReturnFormFields purchase={purchaseQuery.data?.data ?? undefined} />;
  }
  return <ReturnFormFields />;
}
