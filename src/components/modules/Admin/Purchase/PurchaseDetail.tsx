"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { usePermissions } from "@/providers/PermissionProvider";
import { getPurchaseById, getPurchaseReturnById } from "@/services/erp.services";
import { IPurchase, IPurchaseReturn } from "@/types/erp.types";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Loader2, Pencil, Printer, Undo2, Wallet } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { fmtDate, formatTaka, itemLabel, n, PAYMENT_METHODS, PAYMENT_STATUS, PURCHASE_STATUS } from "../Erp/erpUtils";
import { Panel, SimpleTable, StatCard } from "../Erp/ReportParts";
import { PaymentDialog, PaymentsListDialog } from "./PurchasePayments";

const Totals = ({ rows }: { rows: [string, string | number, boolean?][] }) => (
  <div className="ml-auto w-full max-w-sm space-y-1 text-sm">
    {rows.map(([label, value, bold]) => (
      <div key={label} className={bold ? "flex justify-between border-t pt-1 text-base font-bold" : "flex justify-between"}>
        <span>{label}</span>
        <span>{formatTaka(value)}</span>
      </div>
    ))}
  </div>
);

function PurchaseView({ purchase }: { purchase: IPurchase }) {
  const { can } = usePermissions();
  const [paying, setPaying] = useState(false);
  const [listing, setListing] = useState(false);
  const due = n(purchase.grandTotal) - n(purchase.paidAmount);
  const items = purchase.items ?? [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Button asChild variant="ghost" size="sm" className="-ml-2 gap-1.5">
          <Link href="/admin/dashboard/purchases">
            <ArrowLeft className="size-4" /> Purchases
          </Link>
        </Button>
        <div className="flex flex-wrap gap-2">
          {can("purchase.payment") && due > 0 && (
            <Button size="sm" className="gap-1.5" onClick={() => setPaying(true)}>
              <Wallet className="size-4" /> Add payment
            </Button>
          )}
          {can("purchase.payment") && (
            <Button size="sm" variant="outline" onClick={() => setListing(true)}>
              Payments
            </Button>
          )}
          {can("purchaseReturn.manage") && (
            <Button asChild size="sm" variant="outline" className="gap-1.5">
              <Link href={`/admin/dashboard/purchase-returns/add?purchaseId=${purchase.id}`}>
                <Undo2 className="size-4" /> Return items
              </Link>
            </Button>
          )}
          {can("purchase.update") && (
            <Button asChild size="sm" variant="outline" className="gap-1.5">
              <Link href={`/admin/dashboard/purchases/${purchase.id}/edit`}>
                <Pencil className="size-4" /> Edit
              </Link>
            </Button>
          )}
          <Button size="sm" variant="outline" className="gap-1.5" onClick={() => window.print()}>
            <Printer className="size-4" /> Print
          </Button>
        </div>
      </div>

      <Panel>
        <div className="flex flex-col justify-between gap-4 md:flex-row">
          <div>
            <h2 className="text-2xl font-bold">Purchase {purchase.referenceNo}</h2>
            <p className="text-sm text-muted-foreground">
              {fmtDate(purchase.date)} · {purchase.warehouse.name}
              {purchase.createdBy && ` · by ${purchase.createdBy.name}`}
            </p>
            <div className="mt-2 flex gap-2">
              <Badge variant="outline" className={PURCHASE_STATUS[purchase.status].className}>
                {PURCHASE_STATUS[purchase.status].label}
              </Badge>
              <Badge variant="outline" className={PAYMENT_STATUS[purchase.paymentStatus].className}>
                {PAYMENT_STATUS[purchase.paymentStatus].label}
              </Badge>
            </div>
          </div>
          <div className="text-sm md:text-right">
            <p className="text-xs uppercase text-muted-foreground">Supplier</p>
            {purchase.supplier ? (
              <Link href={`/admin/dashboard/suppliers/${purchase.supplier.id}`} className="font-semibold hover:underline">
                {purchase.supplier.companyName}
              </Link>
            ) : (
              <p className="text-muted-foreground">No supplier</p>
            )}
            {purchase.supplier && <p className="text-muted-foreground">{purchase.supplier.name}</p>}
          </div>
        </div>
      </Panel>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Grand total" value={formatTaka(purchase.grandTotal)} />
        <StatCard label="Paid" value={formatTaka(purchase.paidAmount)} tone="good" />
        <StatCard label="Due" value={formatTaka(due)} tone={due > 0 ? "bad" : undefined} />
        <StatCard label="Received" value={`${purchase.totalReceived} / ${purchase.totalQty} pcs`} />
      </div>

      <Panel title="Items">
        <SimpleTable
          rows={items}
          rowKey={(i) => i.id}
          columns={[
            { header: "Product", cell: (i) => itemLabel({ name: i.product.name, combination: i.variant?.combination }) },
            { header: "SKU", cell: (i) => <span className="font-mono text-xs">{i.variant?.sku ?? i.product.sku ?? "—"}</span> },
            { header: "Qty", align: "right", cell: (i) => i.qty },
            { header: "Received", align: "right", cell: (i) => i.received },
            { header: "Unit cost", align: "right", cell: (i) => formatTaka(i.unitCost) },
            { header: "Discount", align: "right", cell: (i) => formatTaka(i.discount) },
            { header: "Tax", align: "right", cell: (i) => `${formatTaka(i.tax)} (${n(i.taxRate)}% ${i.taxMethod === "INCLUDED" ? "incl." : "excl."})` },
            { header: "Expiry", cell: (i) => (i.expireDate ? fmtDate(i.expireDate) : "—") },
            { header: "Total", align: "right", cell: (i) => <span className="font-semibold">{formatTaka(i.total)}</span> },
          ]}
        />
        <Totals
          rows={[
            ["Total cost", purchase.totalCost],
            [`Order tax (${n(purchase.orderTaxRate)}%)`, purchase.orderTax],
            ["Order discount", purchase.orderDiscount],
            ["Shipping", purchase.shippingCost],
            ["Grand total", purchase.grandTotal, true],
          ]}
        />
        {purchase.note && <p className="whitespace-pre-line text-sm text-muted-foreground">Note: {purchase.note}</p>}
      </Panel>

      <Panel title="Payments">
        <SimpleTable
          rows={purchase.payments ?? []}
          rowKey={(p) => p.id}
          empty="No payments yet."
          minWidth={520}
          columns={[
            { header: "Date", cell: (p) => fmtDate(p.date) },
            { header: "Reference", cell: (p) => <span className="font-mono text-xs">{p.reference}</span> },
            { header: "Account", cell: (p) => p.account.name },
            { header: "Method", cell: (p) => PAYMENT_METHODS[p.method] },
            { header: "Amount", align: "right", cell: (p) => formatTaka(p.amount) },
          ]}
        />
      </Panel>

      {(purchase.returns?.length ?? 0) > 0 && (
        <Panel title="Returns">
          <SimpleTable
            rows={purchase.returns ?? []}
            rowKey={(r) => r.id}
            minWidth={480}
            columns={[
              { header: "Date", cell: (r) => fmtDate(r.date) },
              {
                header: "Reference",
                cell: (r) => (
                  <Link href={`/admin/dashboard/purchase-returns/${r.id}`} className="font-mono text-xs hover:underline">
                    {r.referenceNo}
                  </Link>
                ),
              },
              { header: "Refund", cell: (r) => (r.refundMode === "CASH" ? "Cash refund" : "Adjusted against due") },
              { header: "Total", align: "right", cell: (r) => formatTaka(r.grandTotal) },
            ]}
          />
        </Panel>
      )}

      {paying && <PaymentDialog purchase={purchase} payment={null} onClose={() => setPaying(false)} />}
      {listing && <PaymentsListDialog purchase={purchase} onClose={() => setListing(false)} />}
    </div>
  );
}

export default function PurchaseDetail({ id }: { id: string }) {
  const { data, isLoading } = useQuery({ queryKey: ["purchases", "detail", id], queryFn: () => getPurchaseById(id) });
  if (isLoading) return <Loader2 className="mx-auto mt-16 size-8 animate-spin text-primary" />;
  if (!data?.success || !data.data) return <p className="text-muted-foreground">{data?.message || "Purchase not found."}</p>;
  return <PurchaseView purchase={data.data} />;
}

function ReturnView({ ret }: { ret: IPurchaseReturn }) {
  const { can } = usePermissions();
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Button asChild variant="ghost" size="sm" className="-ml-2 gap-1.5">
          <Link href="/admin/dashboard/purchase-returns">
            <ArrowLeft className="size-4" /> Purchase returns
          </Link>
        </Button>
        <div className="flex gap-2">
          {can("purchaseReturn.manage") && (
            <Button asChild size="sm" variant="outline" className="gap-1.5">
              <Link href={`/admin/dashboard/purchase-returns/${ret.id}/edit`}>
                <Pencil className="size-4" /> Edit
              </Link>
            </Button>
          )}
          <Button size="sm" variant="outline" className="gap-1.5" onClick={() => window.print()}>
            <Printer className="size-4" /> Print
          </Button>
        </div>
      </div>
      <Panel>
        <h2 className="text-2xl font-bold">Purchase return {ret.referenceNo}</h2>
        <p className="text-sm text-muted-foreground">
          {fmtDate(ret.date)} · {ret.warehouse.name}
          {ret.supplier && ` · ${ret.supplier.companyName}`}
          {ret.purchase && ` · for ${ret.purchase.referenceNo}`}
        </p>
        <p className="text-sm">
          {ret.refundMode === "CASH"
            ? `Refund received into ${ret.account?.name ?? "an account"}`
            : "Adjusted against the supplier's due (no money moved)"}
        </p>
      </Panel>
      <Panel title="Items">
        <SimpleTable
          rows={ret.items ?? []}
          rowKey={(i) => i.id}
          columns={[
            { header: "Product", cell: (i) => itemLabel({ name: i.product.name, combination: i.variant?.combination }) },
            { header: "Qty", align: "right", cell: (i) => i.qty },
            { header: "Unit cost", align: "right", cell: (i) => formatTaka(i.unitCost) },
            { header: "Discount", align: "right", cell: (i) => formatTaka(i.discount) },
            { header: "Tax", align: "right", cell: (i) => formatTaka(i.tax) },
            { header: "Total", align: "right", cell: (i) => <span className="font-semibold">{formatTaka(i.total)}</span> },
          ]}
        />
        <Totals
          rows={[
            ["Total cost", ret.totalCost],
            [`Order tax (${n(ret.orderTaxRate)}%)`, ret.orderTax],
            ["Grand total", ret.grandTotal, true],
          ]}
        />
        {ret.returnNote && <p className="text-sm">Return note: {ret.returnNote}</p>}
        {ret.staffNote && <p className="text-sm text-muted-foreground print:hidden">Staff note: {ret.staffNote}</p>}
      </Panel>
    </div>
  );
}

export function PurchaseReturnDetail({ id }: { id: string }) {
  const { data, isLoading } = useQuery({ queryKey: ["purchase-returns", "detail", id], queryFn: () => getPurchaseReturnById(id) });
  if (isLoading) return <Loader2 className="mx-auto mt-16 size-8 animate-spin text-primary" />;
  if (!data?.success || !data.data) return <p className="text-muted-foreground">{data?.message || "Return not found."}</p>;
  return <ReturnView ret={data.data} />;
}
