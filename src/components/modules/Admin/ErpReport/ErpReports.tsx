/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { getErpProfitLoss, getErpReport, getPeriodReport } from "@/services/erp.services";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import Link from "next/link";
import { ReactNode, useState } from "react";
import { DepartmentSelect, EmployeeSelect, SupplierSelect } from "../Erp/ErpSelects";
import {
  fmtDate,
  formatTaka,
  itemLabel,
  monthStartInput,
  n,
  PAYMENT_METHODS,
  PAYMENT_STATUS,
  PURCHASE_STATUS,
  thisMonthInput,
  todayInput,
} from "../Erp/erpUtils";
import { DateRangeBar, ExportButtons, Panel, SimpleTable, StatCard, Tabs } from "../Erp/ReportParts";
import WarehouseSelect from "../Inventory/WarehouseSelect";

const useRange = () => useState({ from: monthStartInput(), to: todayInput() });

const useReport = <T,>(path: string, params: Record<string, string>, enabled = true) =>
  useQuery({
    queryKey: ["erp-report", path, params],
    queryFn: () => getErpReport(path, params),
    enabled,
  }) as { data?: { success: boolean; message: string; data: T }; isLoading: boolean };

const Loading = ({ q }: { q: { isLoading: boolean; data?: { success: boolean; message: string } } }) =>
  q.isLoading ? (
    <Loader2 className="mx-auto size-8 animate-spin text-primary" />
  ) : q.data && !q.data.success ? (
    <p className="text-sm text-red-600">{q.data.message}</p>
  ) : null;

const Td = ({ children, right }: { children: ReactNode; right?: boolean }) => (
  <td className={cn("px-3 py-2", right && "text-right")}>{children}</td>
);

// ── Profit and loss ──────────────────────────────────────────────────

export function ProfitLossReport() {
  const [range, setRange] = useRange();
  const q = useQuery({ queryKey: ["erp-report", "profit-loss", range], queryFn: () => getErpProfitLoss(range) });
  const r = q.data?.data;

  const section = (title: string, rows: [string, string | number][]) => (
    <Panel title={title}>
      <dl className="space-y-1 text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between">
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="font-medium">{v}</dd>
          </div>
        ))}
      </dl>
    </Panel>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <DateRangeBar from={range.from} to={range.to} onApply={(from, to) => setRange({ from, to })} required />
        {r && (
          <ExportButtons
            filename="profit-loss"
            rows={() => [
              { Item: "Sale", Value: r.sale.total },
              { Item: "Purchase", Value: r.purchase.total },
              { Item: "Sale return", Value: r.saleReturn.total },
              { Item: "Purchase return", Value: r.purchaseReturn.total },
              { Item: "Expense", Value: r.expense.total },
              { Item: "Payroll", Value: r.payroll.total },
              { Item: "Gross profit", Value: r.profit.gross },
              { Item: "Net profit", Value: r.profit.net },
              { Item: "Gross profit (COGS)", Value: r.profit.grossByCogs },
              { Item: "Cash in hand", Value: r.cashInHand },
            ]}
          />
        )}
      </div>
      <Loading q={q} />
      {r && (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <StatCard label="Gross profit (sale − purchase)" value={formatTaka(r.profit.gross)} />
            <StatCard label="Net profit" value={formatTaka(r.profit.net)} tone={r.profit.net >= 0 ? "good" : "bad"} hint="− expense − payroll + purchase returns" />
            <StatCard label="Gross profit by COGS" value={formatTaka(r.profit.grossByCogs)} tone="primary" hint={`revenue ${formatTaka(r.profit.cogsRevenue)} − cost ${formatTaka(r.profit.cogs)}`} />
            <StatCard label="Cash in hand" value={formatTaka(r.cashInHand)} hint="received − sent − expense − payroll" />
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {section("Sale", [["Orders", r.sale.count], ["Net sales", formatTaka(r.sale.total)], ["Paid", formatTaka(r.sale.paid)], ["Tax", formatTaka(r.sale.tax)]])}
            {section("Purchase", [["Purchases", r.purchase.count], ["Grand total", formatTaka(r.purchase.total)], ["Paid", formatTaka(r.purchase.paid)], ["Tax", formatTaka(r.purchase.tax)]])}
            {section("Returns", [
              ["Sale returns", `${r.saleReturn.count} · ${formatTaka(r.saleReturn.total)}`],
              ["Purchase returns", `${r.purchaseReturn.count} · ${formatTaka(r.purchaseReturn.total)}`],
              ["Purchase return tax", formatTaka(r.purchaseReturn.tax)],
            ])}
            {section("Expense & payroll", [
              ["Expenses", `${r.expense.count} · ${formatTaka(r.expense.total)}`],
              ["Payroll", `${r.payroll.count} · ${formatTaka(r.payroll.total)}`],
            ])}
            {section(`Payment received (${r.paymentReceived.count})`, [
              ...r.paymentReceived.byMethod.map((m): [string, string] => [PAYMENT_METHODS[m.method], formatTaka(m.amount)]),
              ["Total", formatTaka(r.paymentReceived.amount)],
            ])}
            {section(`Payment sent (${r.paymentSent.count})`, [
              ...r.paymentSent.byMethod.map((m): [string, string] => [PAYMENT_METHODS[m.method], formatTaka(m.amount)]),
              ["Total", formatTaka(r.paymentSent.amount)],
            ])}
          </div>
          <Panel title="Per warehouse">
            <SimpleTable
              rows={r.perWarehouse}
              rowKey={(w) => w.id}
              columns={[
                { header: "Warehouse", cell: (w) => w.name },
                { header: "Sale", align: "right", cell: (w) => formatTaka(w.sale) },
                { header: "Sale return", align: "right", cell: (w) => formatTaka(w.saleReturn) },
                { header: "Purchase", align: "right", cell: (w) => formatTaka(w.purchase) },
                { header: "Purchase return", align: "right", cell: (w) => formatTaka(w.purchaseReturn) },
                { header: "Expense", align: "right", cell: (w) => formatTaka(w.expense) },
                { header: "Profit", align: "right", cell: (w) => <span className={w.profit < 0 ? "font-bold text-red-600" : "font-bold"}>{formatTaka(w.profit)}</span> },
              ]}
            />
          </Panel>
          <p className="text-xs text-muted-foreground">
            Order totals are already net of processed returns, so sale returns are shown for information and not subtracted again.
          </p>
        </>
      )}
    </div>
  );
}

// ── Daily / monthly purchase and sale ────────────────────────────────

const PURCHASE_COLS = [
  ["totalDiscount", "Line discount"],
  ["orderDiscount", "Order discount"],
  ["totalTax", "Line tax"],
  ["orderTax", "Order tax"],
  ["shippingCost", "Shipping"],
  ["grandTotal", "Grand total"],
] as const;
const SALE_COLS = [
  ["discount", "Discount"],
  ["tax", "Tax"],
  ["shippingFee", "Shipping"],
  ["grandTotal", "Grand total"],
] as const;

function PeriodReport({ kind, grain }: { kind: "purchase" | "sale"; grain: "daily" | "monthly" }) {
  const now = thisMonthInput();
  const [year, setYear] = useState(Number(now.slice(0, 4)));
  const [month, setMonth] = useState(Number(now.slice(5, 7)));
  const [warehouseId, setWarehouseId] = useState("");
  const params = { year: String(year), ...(grain === "daily" && { month: String(month) }), ...(warehouseId && { warehouseId }) };
  const q = useQuery({ queryKey: ["erp-report", kind, grain, params], queryFn: () => getPeriodReport(kind, grain, params) });
  const r = q.data?.data;
  const cols = kind === "purchase" ? PURCHASE_COLS : SALE_COLS;

  const shift = (delta: number) => {
    if (grain === "monthly") return setYear((y) => y + delta);
    const d = new Date(Date.UTC(year, month - 1 + delta, 1));
    setYear(d.getUTCFullYear());
    setMonth(d.getUTCMonth() + 1);
  };
  const label =
    grain === "daily"
      ? new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" })
      : String(year);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 print:hidden">
          <Button variant="outline" size="icon" className="size-9" onClick={() => shift(-1)} aria-label="Previous">
            <ChevronLeft className="size-4" />
          </Button>
          <span className="w-36 text-center font-semibold">{label}</span>
          <Button variant="outline" size="icon" className="size-9" onClick={() => shift(1)} aria-label="Next">
            <ChevronRight className="size-4" />
          </Button>
          {kind === "purchase" && (
            <div className="w-48">
              <WarehouseSelect value={warehouseId} onChange={setWarehouseId} allowAll className="h-9" />
            </div>
          )}
        </div>
        {r && (
          <ExportButtons
            filename={`${grain}-${kind}-${label}`}
            rows={() => r.rows.map((row) => ({ Period: row.key, Count: row.count, ...Object.fromEntries(cols.map(([k, h]) => [h, n(row[k] as number)])) }))}
          />
        )}
      </div>
      <Loading q={q} />
      {r && (
        <SimpleTable
          rows={r.rows.filter((row) => grain === "monthly" || row.count > 0)}
          rowKey={(row) => row.key}
          empty={`No ${kind}s in ${label}.`}
          columns={[
            {
              header: grain === "daily" ? "Day" : "Month",
              cell: (row) =>
                grain === "daily"
                  ? new Date(`${row.key}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "2-digit", month: "short", timeZone: "UTC" })
                  : new Date(`${row.key}-01T00:00:00Z`).toLocaleDateString("en-GB", { month: "long", timeZone: "UTC" }),
            },
            { header: kind === "purchase" ? "Purchases" : "Orders", align: "right", cell: (row) => row.count },
            ...cols.map(([k, h]) => ({ header: h, align: "right" as const, cell: (row: any) => formatTaka(n(row[k])) })),
          ]}
          footer={
            <tr>
              <Td>Total</Td>
              <Td right>{r.totals.count ?? 0}</Td>
              {cols.map(([k]) => (
                <Td key={k} right>
                  {formatTaka(r.totals[k] ?? 0)}
                </Td>
              ))}
            </tr>
          }
        />
      )}
    </div>
  );
}

function PurchaseByProduct() {
  const [range, setRange] = useRange();
  const [warehouseId, setWarehouseId] = useState("");
  const q = useReport<any[]>("purchase/products", { ...range, ...(warehouseId && { warehouseId }) });
  const rows = q.data?.data ?? [];
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <DateRangeBar from={range.from} to={range.to} onApply={(from, to) => setRange({ from, to })} required>
          <div className="w-48">
            <WarehouseSelect value={warehouseId} onChange={setWarehouseId} allowAll className="h-9" />
          </div>
        </DateRangeBar>
        <ExportButtons filename="purchase-by-product" rows={() => rows.map((r) => ({ Product: itemLabel(r), SKU: r.sku ?? "", Ordered: r.qty, Received: r.received, Amount: r.amount }))} />
      </div>
      <SimpleTable
        isLoading={q.isLoading}
        rows={rows}
        rowKey={(r) => `${r.productId}:${r.variantId ?? ""}`}
        empty="No purchases in this period."
        columns={[
          { header: "Product", cell: (r) => itemLabel(r) },
          { header: "SKU", cell: (r) => <span className="font-mono text-xs">{r.sku ?? "—"}</span> },
          { header: "Ordered", align: "right", cell: (r) => r.qty },
          { header: "Received", align: "right", cell: (r) => r.received },
          { header: "Amount", align: "right", cell: (r) => formatTaka(r.amount) },
        ]}
      />
    </div>
  );
}

export function PurchaseReports() {
  const [tab, setTab] = useState<"daily" | "monthly" | "product">("daily");
  return (
    <div className="space-y-4">
      <Tabs tabs={[{ value: "daily", label: "Daily" }, { value: "monthly", label: "Monthly" }, { value: "product", label: "By product" }]} value={tab} onChange={setTab} />
      {tab === "product" ? <PurchaseByProduct /> : <PeriodReport kind="purchase" grain={tab} key={tab} />}
    </div>
  );
}

function BestSellers() {
  const [range, setRange] = useRange();
  const q = useReport<{ byQty: any[]; byAmount: any[] }>("best-sellers", range);
  const d = q.data?.data;
  const table = (rows: any[]) => (
    <SimpleTable
      isLoading={q.isLoading}
      rows={rows}
      rowKey={(r) => r.productId}
      minWidth={360}
      columns={[
        { header: "#", cell: (_r, i) => i + 1 },
        { header: "Product", cell: (r) => r.name },
        { header: "Qty", align: "right", cell: (r) => r.qty },
        { header: "Amount", align: "right", cell: (r) => formatTaka(r.amount) },
      ]}
    />
  );
  return (
    <div className="space-y-3">
      <DateRangeBar from={range.from} to={range.to} onApply={(from, to) => setRange({ from, to })} required />
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="By quantity">{table(d?.byQty ?? [])}</Panel>
        <Panel title="By amount">{table(d?.byAmount ?? [])}</Panel>
      </div>
    </div>
  );
}

export function SaleReports() {
  const [tab, setTab] = useState<"daily" | "monthly" | "best">("daily");
  return (
    <div className="space-y-4">
      <Tabs tabs={[{ value: "daily", label: "Daily" }, { value: "monthly", label: "Monthly" }, { value: "best", label: "Best sellers" }]} value={tab} onChange={setTab} />
      {tab === "best" ? <BestSellers /> : <PeriodReport kind="sale" grain={tab} key={tab} />}
    </div>
  );
}

// ── Payments and due ─────────────────────────────────────────────────

export function PaymentReport() {
  const [range, setRange] = useRange();
  const [type, setType] = useState("all");
  const q = useReport<{ rows: any[]; total: string }>("payments", { ...range, type });
  const d = q.data?.data;
  const rows = d?.rows ?? [];
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <DateRangeBar from={range.from} to={range.to} onApply={(from, to) => setRange({ from, to })} required>
          <Select value={type} onValueChange={setType}>
            <SelectTrigger className="h-9 w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All payments</SelectItem>
              <SelectItem value="sale">Sale payments</SelectItem>
              <SelectItem value="purchase">Purchase payments</SelectItem>
            </SelectContent>
          </Select>
        </DateRangeBar>
        <ExportButtons
          filename="payments"
          rows={() =>
            rows.map((p) => ({
              Date: fmtDate(p.date),
              Reference: p.reference,
              For: p.order?.orderNumber ?? p.purchase?.referenceNo ?? "",
              Method: PAYMENT_METHODS[p.method as keyof typeof PAYMENT_METHODS],
              Account: p.account?.name,
              Amount: n(p.amount),
              User: p.createdBy?.name ?? "",
            }))
          }
        />
      </div>
      <SimpleTable
        isLoading={q.isLoading}
        rows={rows}
        rowKey={(p) => p.id}
        empty="No payments in this period."
        columns={[
          { header: "Date", cell: (p) => fmtDate(p.date) },
          { header: "Reference", cell: (p) => <span className="font-mono text-xs">{p.reference}</span> },
          {
            header: "For",
            cell: (p) =>
              p.purchase ? (
                <Link href={`/admin/dashboard/purchases/${p.purchase.id}`} className="font-mono text-xs hover:underline">
                  {p.purchase.referenceNo}
                </Link>
              ) : (
                <span className="font-mono text-xs">{p.order?.orderNumber ?? "—"}</span>
              ),
          },
          { header: "Method", cell: (p) => PAYMENT_METHODS[p.method as keyof typeof PAYMENT_METHODS] },
          { header: "Account", cell: (p) => p.account?.name },
          { header: "User", cell: (p) => p.createdBy?.name ?? "—" },
          { header: "Amount", align: "right", cell: (p) => formatTaka(p.amount) },
        ]}
        footer={
          <tr>
            <td className="px-3 py-2" colSpan={6}>
              Total
            </td>
            <Td right>{formatTaka(d?.total ?? 0)}</Td>
          </tr>
        }
      />
    </div>
  );
}

export function DueReport() {
  const [range, setRange] = useState({ from: "", to: "" });
  const [supplier, setSupplier] = useState<{ id: string; label: string | null }>({ id: "", label: null });
  const q = useReport<{ rows: any[]; totals: any }>("due", { ...range, ...(supplier.id && { supplierId: supplier.id }) });
  const d = q.data?.data;
  const rows = d?.rows ?? [];
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <DateRangeBar from={range.from} to={range.to} onApply={(from, to) => setRange({ from, to })}>
          <div className="w-56">
            <SupplierSelect value={supplier.id} label={supplier.label} onChange={(id, label) => setSupplier({ id, label })} placeholder="Any supplier" />
          </div>
        </DateRangeBar>
        <ExportButtons
          filename="purchase-due"
          rows={() => rows.map((r) => ({ Date: fmtDate(r.date), Reference: r.referenceNo, Supplier: r.supplier?.companyName ?? "", Total: n(r.grandTotal), Paid: n(r.paidAmount), Due: n(r.due) }))}
        />
      </div>
      <SimpleTable
        isLoading={q.isLoading}
        rows={rows}
        rowKey={(r) => r.id}
        empty="Nothing is due."
        columns={[
          { header: "Date", cell: (r) => fmtDate(r.date) },
          { header: "Reference", cell: (r) => <Link href={`/admin/dashboard/purchases/${r.id}`} className="font-mono text-xs hover:underline">{r.referenceNo}</Link> },
          { header: "Supplier", cell: (r) => r.supplier?.companyName ?? "—" },
          { header: "Total", align: "right", cell: (r) => formatTaka(r.grandTotal) },
          { header: "Paid", align: "right", cell: (r) => formatTaka(r.paidAmount) },
          { header: "Due", align: "right", cell: (r) => <span className="font-bold text-red-600">{formatTaka(r.due)}</span> },
        ]}
        footer={
          d && (
            <tr>
              <td className="px-3 py-2" colSpan={3}>
                Total
              </td>
              <Td right>{formatTaka(d.totals.grandTotal)}</Td>
              <Td right>{formatTaka(d.totals.paid)}</Td>
              <Td right>{formatTaka(d.totals.due)}</Td>
            </tr>
          )
        }
      />
    </div>
  );
}

// ── Supplier report ──────────────────────────────────────────────────

const lineItems = (items: any[]) => items.map((i) => `${itemLabel({ name: i.product.name, combination: i.variant?.combination })} × ${i.qty}`).join(", ");

export function SupplierReport() {
  const [range, setRange] = useRange();
  const [supplier, setSupplier] = useState<{ id: string; label: string | null }>({ id: "", label: null });
  const q = useReport<any>("supplier", { ...range, supplierId: supplier.id }, Boolean(supplier.id));
  const d = q.data?.data;
  return (
    <div className="space-y-4">
      <DateRangeBar from={range.from} to={range.to} onApply={(from, to) => setRange({ from, to })}>
        <div className="w-64">
          <SupplierSelect value={supplier.id} label={supplier.label} onChange={(id, label) => setSupplier({ id, label })} placeholder="Choose a supplier *" />
        </div>
      </DateRangeBar>
      {!supplier.id && <p className="text-sm text-muted-foreground">Choose a supplier to see the report.</p>}
      {supplier.id && <Loading q={q} />}
      {d && (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <StatCard label="Purchased" value={formatTaka(d.summary.totalPurchased)} />
            <StatCard label="Paid" value={formatTaka(d.summary.totalPaid)} tone="good" />
            <StatCard label="Returned" value={formatTaka(d.summary.totalReturned)} />
            <StatCard label="Due (this period)" value={formatTaka(d.summary.due)} tone="primary" />
          </div>
          <Panel title="Purchases" action={<ExportButtons filename={`supplier-${d.supplier.companyName}`} rows={() => d.purchases.map((p: any) => ({ Date: fmtDate(p.date), Reference: p.referenceNo, Warehouse: p.warehouse.name, Items: lineItems(p.items), Total: n(p.grandTotal), Paid: n(p.paidAmount), Due: n(p.due), Status: p.status }))} />}>
            <SimpleTable
              rows={d.purchases}
              rowKey={(p: any) => p.id}
              empty="No purchases."
              columns={[
                { header: "Date", cell: (p: any) => fmtDate(p.date) },
                { header: "Reference", cell: (p: any) => <Link href={`/admin/dashboard/purchases/${p.id}`} className="font-mono text-xs hover:underline">{p.referenceNo}</Link> },
                { header: "Warehouse", cell: (p: any) => p.warehouse.name },
                { header: "Items", cell: (p: any) => <span className="text-xs">{lineItems(p.items)}</span> },
                { header: "Total", align: "right", cell: (p: any) => formatTaka(p.grandTotal) },
                { header: "Paid", align: "right", cell: (p: any) => formatTaka(p.paidAmount) },
                { header: "Due", align: "right", cell: (p: any) => formatTaka(p.due) },
                { header: "Status", cell: (p: any) => `${PURCHASE_STATUS[p.status as keyof typeof PURCHASE_STATUS].label} · ${PAYMENT_STATUS[p.paymentStatus as keyof typeof PAYMENT_STATUS].label}` },
              ]}
            />
          </Panel>
          <Panel title="Payments">
            <SimpleTable
              rows={d.payments}
              rowKey={(p: any) => p.id}
              empty="No payments."
              columns={[
                { header: "Date", cell: (p: any) => fmtDate(p.date) },
                { header: "Reference", cell: (p: any) => <span className="font-mono text-xs">{p.reference}</span> },
                { header: "Purchase", cell: (p: any) => <span className="font-mono text-xs">{p.purchase?.referenceNo}</span> },
                { header: "Method", cell: (p: any) => PAYMENT_METHODS[p.method as keyof typeof PAYMENT_METHODS] },
                { header: "Amount", align: "right", cell: (p: any) => formatTaka(p.amount) },
              ]}
            />
          </Panel>
          <Panel title="Returns">
            <SimpleTable
              rows={d.returns}
              rowKey={(r: any) => r.id}
              empty="No returns."
              columns={[
                { header: "Date", cell: (r: any) => fmtDate(r.date) },
                { header: "Reference", cell: (r: any) => <Link href={`/admin/dashboard/purchase-returns/${r.id}`} className="font-mono text-xs hover:underline">{r.referenceNo}</Link> },
                { header: "Warehouse", cell: (r: any) => r.warehouse.name },
                { header: "Items", cell: (r: any) => <span className="text-xs">{lineItems(r.items)}</span> },
                { header: "Refund", cell: (r: any) => (r.refundMode === "CASH" ? "Cash" : "Against due") },
                { header: "Total", align: "right", cell: (r: any) => formatTaka(r.grandTotal) },
              ]}
            />
          </Panel>
        </>
      )}
    </div>
  );
}

// ── Warehouse report and expiry ──────────────────────────────────────

function WarehouseReport() {
  const [range, setRange] = useRange();
  const [warehouseId, setWarehouseId] = useState("");
  const [tab, setTab] = useState<"purchases" | "sales" | "saleReturns" | "expenses">("purchases");
  const q = useReport<any>("warehouse", { ...range, warehouseId }, Boolean(warehouseId));
  const d = q.data?.data;
  const saleCols = [
    { header: "Date", cell: (s: any) => fmtDate(s.date) },
    { header: "Order", cell: (s: any) => <span className="font-mono text-xs">{s.orderNumber ?? "—"}</span> },
    { header: "Product", cell: (s: any) => itemLabel({ name: s.product, combination: s.combination }) },
    { header: "Qty", align: "right" as const, cell: (s: any) => s.qty },
    { header: "Amount", align: "right" as const, cell: (s: any) => formatTaka(s.amount) },
  ];
  return (
    <div className="space-y-3">
      <DateRangeBar from={range.from} to={range.to} onApply={(from, to) => setRange({ from, to })} required>
        <div className="w-52">
          <WarehouseSelect value={warehouseId} onChange={setWarehouseId} placeholder="Choose a warehouse *" className="h-9" />
        </div>
      </DateRangeBar>
      {!warehouseId && <p className="text-sm text-muted-foreground">Choose a warehouse.</p>}
      {warehouseId && <Loading q={q} />}
      {d && (
        <>
          <Tabs
            tabs={[
              { value: "purchases", label: `Purchases (${d.purchases.length})` },
              { value: "sales", label: `Sales (${d.sales.length})` },
              { value: "saleReturns", label: `Sale returns (${d.saleReturns.length})` },
              { value: "expenses", label: `Expenses (${d.expenses.length})` },
            ]}
            value={tab}
            onChange={setTab}
          />
          {tab === "purchases" && (
            <SimpleTable
              rows={d.purchases}
              rowKey={(p: any) => p.id}
              empty="No purchases."
              columns={[
                { header: "Date", cell: (p: any) => fmtDate(p.date) },
                { header: "Reference", cell: (p: any) => <Link href={`/admin/dashboard/purchases/${p.id}`} className="font-mono text-xs hover:underline">{p.referenceNo}</Link> },
                { header: "Supplier", cell: (p: any) => p.supplier?.companyName ?? "—" },
                { header: "Items", cell: (p: any) => <span className="text-xs">{lineItems(p.items)}</span> },
                { header: "Total", align: "right", cell: (p: any) => formatTaka(p.grandTotal) },
              ]}
            />
          )}
          {tab === "sales" && <SimpleTable rows={d.sales} rowKey={(_s: any, i) => `s${i}`} empty="No sales." columns={saleCols} />}
          {tab === "saleReturns" && <SimpleTable rows={d.saleReturns} rowKey={(_s: any, i) => `r${i}`} empty="No sale returns." columns={saleCols} />}
          {tab === "expenses" && (
            <SimpleTable
              rows={d.expenses}
              rowKey={(e: any) => e.id}
              empty="No expenses."
              columns={[
                { header: "Date", cell: (e: any) => fmtDate(e.date) },
                { header: "Reference", cell: (e: any) => <span className="font-mono text-xs">{e.referenceNo}</span> },
                { header: "Category", cell: (e: any) => e.category.name },
                { header: "Name", cell: (e: any) => e.name },
                { header: "Amount", align: "right", cell: (e: any) => formatTaka(e.amount) },
              ]}
            />
          )}
        </>
      )}
    </div>
  );
}

function ExpiryReport() {
  const [range, setRange] = useState({ from: todayInput(), to: `${Number(todayInput().slice(0, 4)) + 1}${todayInput().slice(4)}` });
  const q = useReport<any[]>("expiry", range);
  const rows = q.data?.data ?? [];
  const today = todayInput();
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <DateRangeBar from={range.from} to={range.to} onApply={(from, to) => setRange({ from, to })} required />
        <ExportButtons filename="expiry" rows={() => rows.map((r) => ({ Expiry: fmtDate(r.expireDate), Product: itemLabel({ name: r.product.name, combination: r.variant?.combination }), Purchase: r.purchase.referenceNo, Warehouse: r.purchase.warehouse.name, Received: r.received }))} />
      </div>
      <SimpleTable
        isLoading={q.isLoading}
        rows={rows}
        rowKey={(r) => r.id}
        empty="Nothing expires in this period."
        columns={[
          { header: "Expiry", cell: (r) => <span className={r.expireDate.slice(0, 10) <= today ? "font-bold text-red-600" : ""}>{fmtDate(r.expireDate)}</span> },
          { header: "Product", cell: (r) => itemLabel({ name: r.product.name, combination: r.variant?.combination }) },
          { header: "SKU", cell: (r) => <span className="font-mono text-xs">{r.variant?.sku ?? r.product.sku ?? "—"}</span> },
          { header: "Purchase", cell: (r) => <Link href={`/admin/dashboard/purchases/${r.purchase.id}`} className="font-mono text-xs hover:underline">{r.purchase.referenceNo}</Link> },
          { header: "Warehouse", cell: (r) => r.purchase.warehouse.name },
          { header: "Received", align: "right", cell: (r) => r.received },
        ]}
      />
    </div>
  );
}

export function InventoryReports() {
  const [tab, setTab] = useState<"warehouse" | "expiry">("warehouse");
  return (
    <div className="space-y-4">
      <Tabs tabs={[{ value: "warehouse", label: "Warehouse report" }, { value: "expiry", label: "Product expiry" }]} value={tab} onChange={setTab} />
      {tab === "warehouse" ? <WarehouseReport /> : <ExpiryReport />}
    </div>
  );
}

// ── HRM reports ──────────────────────────────────────────────────────

function AttendanceReport() {
  const [month, setMonth] = useState(thisMonthInput());
  const [departmentId, setDepartmentId] = useState("");
  const [employeeId, setEmployeeId] = useState("");
  const q = useReport<{ month: string; workingDays: number; rows: any[] }>("attendance", {
    month,
    ...(departmentId && { departmentId }),
    ...(employeeId && { employeeId }),
  });
  const d = q.data?.data;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="flex flex-wrap items-end gap-2">
          <div className="space-y-1">
            <Label className="text-xs">Month</Label>
            <Input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="h-9 w-44" />
          </div>
          <div className="w-48">
            <DepartmentSelect value={departmentId} onChange={setDepartmentId} allowAll className="h-9" />
          </div>
          <div className="w-52">
            <EmployeeSelect value={employeeId} onChange={setEmployeeId} allowAll className="h-9" />
          </div>
        </div>
        <ExportButtons filename={`attendance-${month}`} rows={() => (d?.rows ?? []).map((r) => ({ Employee: r.name, Department: r.department, Present: r.present, Late: r.late, Leave: r.leave, Absent: r.absent }))} />
      </div>
      {d && <p className="text-xs text-muted-foreground">{d.workingDays} working days so far (Fridays are the weekly holiday).</p>}
      <SimpleTable
        isLoading={q.isLoading}
        rows={d?.rows ?? []}
        rowKey={(r) => r.employeeId}
        empty="No active employees."
        columns={[
          { header: "Employee", cell: (r) => r.name },
          { header: "Department", cell: (r) => r.department },
          { header: "Present", align: "right", cell: (r) => r.present },
          { header: "Late", align: "right", cell: (r) => r.late },
          { header: "Leave", align: "right", cell: (r) => r.leave },
          { header: "Absent", align: "right", cell: (r) => <span className={r.absent > 0 ? "font-semibold text-red-600" : ""}>{r.absent}</span> },
        ]}
      />
    </div>
  );
}

function PayrollReport() {
  const [month, setMonth] = useState(thisMonthInput());
  const q = useReport<{ rows: any[]; byDepartment: any[]; total: string }>("payroll", { month });
  const d = q.data?.data;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="space-y-1">
          <Label className="text-xs">Salary month</Label>
          <Input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="h-9 w-44" />
        </div>
        <ExportButtons filename={`payroll-${month}`} rows={() => (d?.rows ?? []).map((p) => ({ Date: fmtDate(p.date), Reference: p.referenceNo, Employee: p.employee.name, Department: p.employee.department.name, Amount: n(p.amount), Account: p.account.name, Method: p.method }))} />
      </div>
      <div className="grid gap-3 md:grid-cols-4">
        {(d?.byDepartment ?? []).map((g) => (
          <StatCard key={g.department} label={g.department} value={formatTaka(g.amount)} hint={`${g.count} payment(s)`} />
        ))}
        {d && <StatCard label="Total" value={formatTaka(d.total)} tone="primary" />}
      </div>
      <SimpleTable
        isLoading={q.isLoading}
        rows={d?.rows ?? []}
        rowKey={(p) => p.id}
        empty="No payroll for this month."
        columns={[
          { header: "Date", cell: (p) => fmtDate(p.date) },
          { header: "Reference", cell: (p) => <span className="font-mono text-xs">{p.referenceNo}</span> },
          { header: "Employee", cell: (p) => p.employee.name },
          { header: "Department", cell: (p) => p.employee.department.name },
          { header: "Account", cell: (p) => p.account.name },
          { header: "Method", cell: (p) => PAYMENT_METHODS[p.method as keyof typeof PAYMENT_METHODS] },
          { header: "Amount", align: "right", cell: (p) => formatTaka(p.amount) },
        ]}
      />
    </div>
  );
}

function UserReport() {
  const [range, setRange] = useRange();
  const [userId, setUserId] = useState("");
  const users = useReport<{ id: string; name: string; email: string }[]>("users", {});
  const q = useReport<any>("user", { ...range, userId }, Boolean(userId));
  const d = q.data?.data;
  const section = (title: string, rows: any[], cols: any[]) => (
    <Panel title={`${title} (${rows.length})`}>
      <SimpleTable rows={rows} rowKey={(r: any) => r.id} empty={`No ${title.toLowerCase()}.`} columns={cols} minWidth={480} />
    </Panel>
  );
  return (
    <div className="space-y-4">
      <DateRangeBar from={range.from} to={range.to} onApply={(from, to) => setRange({ from, to })} required>
        <Select value={userId} onValueChange={setUserId}>
          <SelectTrigger className="h-9 w-60">
            <SelectValue placeholder="Choose a user *" />
          </SelectTrigger>
          <SelectContent>
            {(users.data?.data ?? []).map((u) => (
              <SelectItem key={u.id} value={u.id}>
                {u.name} · {u.email}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </DateRangeBar>
      {userId && <Loading q={q} />}
      {d && (
        <div className="grid gap-4 lg:grid-cols-2">
          {section("Purchases", d.purchases, [
            { header: "Date", cell: (p: any) => fmtDate(p.date) },
            { header: "Reference", cell: (p: any) => <span className="font-mono text-xs">{p.referenceNo}</span> },
            { header: "Total", align: "right", cell: (p: any) => formatTaka(p.grandTotal) },
          ])}
          {section("Payments", d.payments, [
            { header: "Date", cell: (p: any) => fmtDate(p.date) },
            { header: "Reference", cell: (p: any) => <span className="font-mono text-xs">{p.reference}</span> },
            { header: "For", cell: (p: any) => p.order?.orderNumber ?? p.purchase?.referenceNo ?? "—" },
            { header: "Amount", align: "right", cell: (p: any) => formatTaka(p.amount) },
          ])}
          {section("Expenses", d.expenses, [
            { header: "Date", cell: (e: any) => fmtDate(e.date) },
            { header: "Name", cell: (e: any) => e.name },
            { header: "Amount", align: "right", cell: (e: any) => formatTaka(e.amount) },
          ])}
          {section("Payroll", d.payrolls, [
            { header: "Date", cell: (p: any) => fmtDate(p.date) },
            { header: "Employee", cell: (p: any) => p.employee.name },
            { header: "Amount", align: "right", cell: (p: any) => formatTaka(p.amount) },
          ])}
        </div>
      )}
    </div>
  );
}

export function HrmReports() {
  const [tab, setTab] = useState<"attendance" | "payroll" | "user">("attendance");
  return (
    <div className="space-y-4">
      <Tabs tabs={[{ value: "attendance", label: "Attendance" }, { value: "payroll", label: "Payroll" }, { value: "user", label: "User activity" }]} value={tab} onChange={setTab} />
      {tab === "attendance" && <AttendanceReport />}
      {tab === "payroll" && <PayrollReport />}
      {tab === "user" && <UserReport />}
    </div>
  );
}
