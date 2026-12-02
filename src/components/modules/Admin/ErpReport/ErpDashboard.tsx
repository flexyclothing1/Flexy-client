"use client";

import ResponsiveChartContainer from "@/components/shared/ResponsiveChartContainer";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { usePermissions } from "@/providers/PermissionProvider";
import { getErpDashboard } from "@/services/erp.services";
import { IBestSeller } from "@/types/erp.types";
import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, Tooltip, XAxis, YAxis } from "recharts";
import { fmtDate, formatTaka, n, PAYMENT_METHODS } from "../Erp/erpUtils";
import { Panel, SimpleTable, StatCard, Tabs } from "../Erp/ReportParts";
import WarehouseSelect from "../Inventory/WarehouseSelect";

const S1 = "var(--erp-series-1)";
const S2 = "var(--erp-series-2)";
const AXIS = { fontSize: 11, fill: "var(--muted-foreground)" };
const compact = (v: number) => (Math.abs(v) >= 1000 ? `${Math.round(v / 1000)}k` : String(Math.round(v)));
const monthName = (ym: string) => new Date(`${ym}-01T00:00:00Z`).toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" });

const ChartTooltip = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  formatter: (value: any, name: any) => [formatTaka(Number(value ?? 0)), String(name)],
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  labelFormatter: (label: any) => monthName(String(label)),
  contentStyle: { background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12, color: "var(--popover-foreground)" },
  cursor: { stroke: "var(--border)" },
};

const BestList = ({ rows, by }: { rows: IBestSeller[]; by: "qty" | "amount" }) => (
  <SimpleTable
    rows={rows}
    rowKey={(r) => r.productId}
    minWidth={280}
    empty="No sales yet."
    columns={[
      { header: "Product", cell: (r) => <span className="font-medium">{r.name}</span> },
      { header: by === "qty" ? "Qty" : "Amount", align: "right", cell: (r) => (by === "qty" ? r.qty : formatTaka(r.amount)) },
    ]}
  />
);

export default function ErpDashboard() {
  const { isStaff } = usePermissions();
  const [period, setPeriod] = useState("month");
  const [warehouseId, setWarehouseId] = useState("");
  const [best, setBest] = useState<"month" | "yearQty" | "yearAmount">("month");
  const [recent, setRecent] = useState<"orders" | "purchases" | "payments">("orders");

  const { data, isLoading } = useQuery({
    queryKey: ["erp-dashboard", period, warehouseId],
    queryFn: () => getErpDashboard({ period, ...(warehouseId && { warehouseId }) }),
  });
  const d = data?.data;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xl font-bold">Business overview</h3>
        <div className="flex flex-wrap gap-2">
          <Select value={period} onValueChange={setPeriod}>
            <SelectTrigger className="h-9 w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="today">Today</SelectItem>
              <SelectItem value="7d">Last 7 days</SelectItem>
              <SelectItem value="month">This month</SelectItem>
              <SelectItem value="year">This year</SelectItem>
            </SelectContent>
          </Select>
          {!isStaff && (
            <div className="w-48">
              <WarehouseSelect value={warehouseId} onChange={setWarehouseId} allowAll className="h-9" />
            </div>
          )}
        </div>
      </div>

      {isLoading && <Loader2 className="mx-auto size-8 animate-spin text-primary" />}
      {data && !data.success && <p className="text-sm text-muted-foreground">{data.message}</p>}

      {d && (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            <StatCard label="Revenue (net sales)" value={formatTaka(d.kpis.revenue)} hint={`${d.kpis.orderCount} orders`} />
            <StatCard label="Sale returns" value={formatTaka(d.kpis.saleReturn)} />
            <StatCard label="Purchases" value={formatTaka(d.kpis.purchase)} />
            <StatCard label="Purchase returns" value={formatTaka(d.kpis.purchaseReturn)} />
            <StatCard label="Profit" value={formatTaka(d.kpis.profit)} tone={d.kpis.profit >= 0 ? "good" : "bad"} hint="revenue + purchase returns − purchases" />
            <StatCard label="Expenses" value={formatTaka(d.kpis.expense)} hint={`Purchase due ${formatTaka(d.kpis.purchaseDue)}`} />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Panel title="Cash flow, last 6 months">
              <div className="h-64">
                <ResponsiveChartContainer>
                  <LineChart data={d.cashFlow} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                    <CartesianGrid vertical={false} stroke="var(--border)" strokeOpacity={0.6} />
                    <XAxis dataKey="month" tickFormatter={monthName} tick={AXIS} axisLine={false} tickLine={false} />
                    <YAxis tickFormatter={compact} tick={AXIS} axisLine={false} tickLine={false} width={44} />
                    <Tooltip {...ChartTooltip} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Line type="monotone" dataKey="received" name="Received" stroke={S1} strokeWidth={2} dot={{ r: 4 }} activeDot={{ r: 5 }} />
                    <Line type="monotone" dataKey="sent" name="Sent" stroke={S2} strokeWidth={2} dot={{ r: 4 }} activeDot={{ r: 5 }} />
                  </LineChart>
                </ResponsiveChartContainer>
              </div>
              <p className="text-xs text-muted-foreground">
                Received = sale payments + purchase refunds. Sent = purchase payments + sale refunds + expenses + payroll.
              </p>
            </Panel>

            <Panel title={`Sale vs purchase, ${d.yearly[0]?.month.slice(0, 4)}`}>
              <div className="h-64">
                <ResponsiveChartContainer>
                  <BarChart data={d.yearly} margin={{ top: 8, right: 12, left: 0, bottom: 0 }} barGap={2}>
                    <CartesianGrid vertical={false} stroke="var(--border)" strokeOpacity={0.6} />
                    <XAxis dataKey="month" tickFormatter={monthName} tick={AXIS} axisLine={false} tickLine={false} />
                    <YAxis tickFormatter={compact} tick={AXIS} axisLine={false} tickLine={false} width={44} />
                    <Tooltip {...ChartTooltip} cursor={{ fill: "var(--muted)", opacity: 0.4 }} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="sale" name="Sale" fill={S1} radius={[4, 4, 0, 0]} maxBarSize={18} />
                    <Bar dataKey="purchase" name="Purchase" fill={S2} radius={[4, 4, 0, 0]} maxBarSize={18} />
                  </BarChart>
                </ResponsiveChartContainer>
              </div>
            </Panel>
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            <StatCard label="This month: money received" value={formatTaka(d.thisMonthMoney.received)} tone="good" />
            <StatCard label="This month: money sent" value={formatTaka(d.thisMonthMoney.sent)} tone="bad" />
            <StatCard label="This month: net" value={formatTaka(d.thisMonthMoney.net)} tone="primary" />
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <Panel title="Best sellers">
              <Tabs
                tabs={[
                  { value: "month", label: "Month (qty)" },
                  { value: "yearQty", label: "Year (qty)" },
                  { value: "yearAmount", label: "Year (amount)" },
                ]}
                value={best}
                onChange={setBest}
              />
              {best === "month" && <BestList rows={d.bestSellers.monthByQty} by="qty" />}
              {best === "yearQty" && <BestList rows={d.bestSellers.yearByQty} by="qty" />}
              {best === "yearAmount" && <BestList rows={d.bestSellers.yearByAmount} by="amount" />}
            </Panel>
            <Panel title="Low stock" action={<Link href="/admin/dashboard/low-stock" className="text-xs text-primary hover:underline">View all</Link>}>
              <SimpleTable
                rows={d.lowStock}
                rowKey={(p) => p.id}
                minWidth={260}
                empty="Nothing is running low."
                columns={[
                  { header: "Product", cell: (p) => p.name },
                  { header: "Stock", align: "right", cell: (p) => <span className={p.stock <= 0 ? "font-bold text-red-600" : "font-semibold"}>{p.stock}</span> },
                ]}
              />
            </Panel>
            <Panel title="Top customers this month">
              <SimpleTable
                rows={d.topCustomers}
                rowKey={(c) => c.phone}
                minWidth={260}
                empty="No orders this month."
                columns={[
                  { header: "Customer", cell: (c) => <div><p className="font-medium">{c.name}</p><p className="text-xs text-muted-foreground">{c.phone} · {c.orders} orders</p></div> },
                  { header: "Amount", align: "right", cell: (c) => formatTaka(c.amount) },
                ]}
              />
            </Panel>
          </div>

          <Panel title="Recent activity">
            <Tabs
              tabs={[
                { value: "orders", label: "Orders" },
                { value: "purchases", label: "Purchases" },
                { value: "payments", label: "Payments" },
              ]}
              value={recent}
              onChange={setRecent}
            />
            {recent === "orders" && (
              <SimpleTable
                rows={d.recent.orders}
                rowKey={(o) => o.id}
                columns={[
                  { header: "Date", cell: (o) => fmtDate(o.createdAt) },
                  { header: "Order", cell: (o) => <span className="font-mono text-xs">{o.orderNumber ?? "—"}</span> },
                  { header: "Customer", cell: (o) => o.fullName ?? "—" },
                  { header: "Status", cell: (o) => `${o.orderStatus.toLowerCase()} · ${o.paymentStatus.toLowerCase()}` },
                  { header: "Total", align: "right", cell: (o) => formatTaka(o.totalAmount) },
                ]}
              />
            )}
            {recent === "purchases" && (
              <SimpleTable
                rows={d.recent.purchases}
                rowKey={(p) => p.id}
                columns={[
                  { header: "Date", cell: (p) => fmtDate(p.date) },
                  { header: "Reference", cell: (p) => <Link href={`/admin/dashboard/purchases/${p.id}`} className="font-mono text-xs hover:underline">{p.referenceNo}</Link> },
                  { header: "Supplier", cell: (p) => p.supplier?.companyName ?? "—" },
                  { header: "Status", cell: (p) => `${p.status.toLowerCase()} · ${p.paymentStatus.toLowerCase()}` },
                  { header: "Total", align: "right", cell: (p) => formatTaka(p.grandTotal) },
                ]}
              />
            )}
            {recent === "payments" && (
              <SimpleTable
                rows={d.recent.payments}
                rowKey={(p) => p.id}
                columns={[
                  { header: "Date", cell: (p) => fmtDate(p.date) },
                  { header: "Reference", cell: (p) => <span className="font-mono text-xs">{p.reference}</span> },
                  { header: "For", cell: (p) => p.order?.orderNumber ?? p.purchase?.referenceNo ?? "—" },
                  { header: "Method", cell: (p) => PAYMENT_METHODS[p.method] },
                  { header: "Amount", align: "right", cell: (p) => formatTaka(n(p.amount)) },
                ]}
              />
            )}
          </Panel>
        </>
      )}
    </div>
  );
}
