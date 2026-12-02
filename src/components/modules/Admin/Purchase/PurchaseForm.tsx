"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { createPurchase, getPurchaseById, updatePurchase } from "@/services/erp.services";
import { IPurchase, PurchaseStatus } from "@/types/erp.types";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { SupplierSelect } from "../Erp/ErpSelects";
import { calcPurchaseTotals, formatTaka, n, PURCHASE_STATUS, toDateInput, todayInput } from "../Erp/erpUtils";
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

function PurchaseFormFields({ purchase }: { purchase?: IPurchase }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [date, setDate] = useState(purchase ? toDateInput(purchase.date) : todayInput());
  const [supplierId, setSupplierId] = useState(purchase?.supplierId ?? "");
  const [supplierLabel, setSupplierLabel] = useState<string | null>(purchase?.supplier?.companyName ?? null);
  const [warehouseId, setWarehouseId] = useState(purchase?.warehouseId ?? "");
  const [status, setStatus] = useState<PurchaseStatus>(purchase?.status ?? "RECEIVED");
  const [orderTaxRate, setOrderTaxRate] = useState(purchase ? String(n(purchase.orderTaxRate)) : "0");
  const [orderDiscount, setOrderDiscount] = useState(purchase ? String(n(purchase.orderDiscount)) : "0");
  const [shipping, setShipping] = useState(purchase ? String(n(purchase.shippingCost)) : "0");
  const [note, setNote] = useState(purchase?.note ?? "");
  const [lines, setLines] = useState<DocLine[]>(purchase?.items ? linesFromItems(purchase.items) : []);
  const [saving, setSaving] = useState(false);

  const computed = lines.map((l) => ({ ...computeLine(l), qty: n(l.qty), discount: n(l.discount) }));
  const totals = calcPurchaseTotals(computed, {
    orderTaxRate: n(orderTaxRate),
    orderDiscount: n(orderDiscount),
    shippingCost: n(shipping),
  });

  const save = async () => {
    if (!warehouseId) return toast.error("Choose the warehouse the goods go into");
    const problem = validateLines(lines, status === "PARTIAL");
    if (problem) return toast.error(problem);
    if (n(orderDiscount) > totals.totalCost) return toast.error("The order discount is larger than the total cost");

    const payload = {
      date,
      supplierId: supplierId || null,
      warehouseId,
      status,
      orderTaxRate: n(orderTaxRate),
      orderDiscount: n(orderDiscount),
      shippingCost: n(shipping),
      note: note.trim() || null,
      items: linesToPayload(lines, status === "PARTIAL", true),
    };

    setSaving(true);
    try {
      const result = purchase ? await updatePurchase(purchase.id, payload) : await createPurchase(payload);
      if (!result.success || !result.data) return toast.error(result.message);
      toast.success(purchase ? "Purchase updated" : `Purchase ${result.data.referenceNo} saved`);
      void queryClient.invalidateQueries({ queryKey: ["purchases"] });
      void queryClient.invalidateQueries({ queryKey: ["warehouses"] });
      void queryClient.invalidateQueries({ queryKey: ["supplier"] });
      router.push(`/admin/dashboard/purchases/${result.data.id}`);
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
        </div>
        <div className="space-y-1.5">
          <Label>Warehouse *</Label>
          <WarehouseSelect value={warehouseId} onChange={setWarehouseId} />
        </div>
        <div className="space-y-1.5">
          <Label>Status</Label>
          <Select value={status} onValueChange={(v) => setStatus(v as PurchaseStatus)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(PURCHASE_STATUS) as PurchaseStatus[]).map((s) => (
                <SelectItem key={s} value={s}>
                  {PURCHASE_STATUS[s].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">{PURCHASE_STATUS[status].hint}</p>
        </div>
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

        <PurchaseLinesTable lines={lines} setLines={setLines} showReceived={status === "PARTIAL"} showExpiry />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Note</Label>
            <Textarea rows={4} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional" />
          </div>
          <div className="space-y-2 rounded-lg border bg-muted/30 p-4 text-sm">
            <Row label={`Items (${lines.length}, ${totals.totalQty} pcs)`} value={formatTaka(totals.totalCost)} />
            <Row label="Line discounts" value={formatTaka(totals.totalDiscount)} muted />
            <Row label="Line tax" value={formatTaka(totals.totalTax)} muted />
            <NumberRow label="Order tax %" value={orderTaxRate} onChange={setOrderTaxRate} suffix={formatTaka(totals.orderTax)} />
            <NumberRow label="Order discount" value={orderDiscount} onChange={setOrderDiscount} />
            <NumberRow label="Shipping cost" value={shipping} onChange={setShipping} />
            <div className="flex justify-between border-t pt-2 text-base font-bold">
              <span>Grand total</span>
              <span>{formatTaka(totals.grandTotal)}</span>
            </div>
            {purchase && n(purchase.paidAmount) > 0 && (
              <p className="text-xs text-muted-foreground">Already paid: {formatTaka(purchase.paidAmount)}</p>
            )}
          </div>
        </div>
      </div>

      <div className="flex justify-end gap-2">
        <Button asChild variant="outline" disabled={saving}>
          <Link href="/admin/dashboard/purchases">Cancel</Link>
        </Button>
        <Button onClick={save} disabled={saving}>
          {saving && <Loader2 className="mr-2 size-4 animate-spin" />}
          {purchase ? "Save Changes" : "Save Purchase"}
        </Button>
      </div>
    </div>
  );
}

const Row = ({ label, value, muted }: { label: string; value: string; muted?: boolean }) => (
  <div className={muted ? "flex justify-between text-muted-foreground" : "flex justify-between"}>
    <span>{label}</span>
    <span>{value}</span>
  </div>
);

const NumberRow = ({ label, value, onChange, suffix }: { label: string; value: string; onChange: (v: string) => void; suffix?: string }) => (
  <div className="flex items-center justify-between gap-4">
    <span>{label}</span>
    <div className="flex items-center gap-2">
      {suffix && <span className="text-xs text-muted-foreground">{suffix}</span>}
      <Input type="number" min="0" step="any" value={value} onChange={(e) => onChange(e.target.value)} className="h-8 w-28 text-right" />
    </div>
  </div>
);

export default function PurchaseForm({ id }: { id?: string }) {
  const { data, isLoading } = useQuery({
    queryKey: ["purchases", "detail", id],
    queryFn: () => getPurchaseById(id!),
    enabled: Boolean(id),
  });
  if (!id) return <PurchaseFormFields />;
  if (isLoading) return <Loader2 className="mx-auto mt-16 size-8 animate-spin text-primary" />;
  if (!data?.success || !data.data) return <p className="text-muted-foreground">{data?.message || "Purchase not found."}</p>;
  return <PurchaseFormFields purchase={data.data} />;
}
