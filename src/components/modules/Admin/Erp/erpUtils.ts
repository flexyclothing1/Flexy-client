import { PaymentMethod, PurchasePaymentStatus, PurchaseStatus } from "@/types/erp.types";

export { formatQty, formatTaka, itemLabel, toDateInput, todayInput } from "../Inventory/inventoryUtils";

export const n = (value: string | number | null | undefined) => {
  const v = Number(value ?? 0);
  return isNaN(v) ? 0 : v;
};

// "2026-11" for the current month in Bangladesh time
export const thisMonthInput = () => new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString().slice(0, 7);

// First day of the current month, YYYY-MM-DD
export const monthStartInput = () => `${thisMonthInput()}-01`;

export const PAYMENT_METHODS: Record<PaymentMethod, string> = {
  CASH: "Cash",
  CARD: "Card",
  CHEQUE: "Cheque",
  BANK: "Bank transfer",
  MOBILE_BANKING: "Mobile banking",
  GIFT_CARD: "Gift card",
  DEPOSIT: "Deposit",
  OTHER: "Other",
};

export const PURCHASE_STATUS: Record<PurchaseStatus, { label: string; className: string; hint: string }> = {
  ORDERED: {
    label: "Ordered",
    className: "border-slate-200 bg-slate-500/10 text-slate-600",
    hint: "A purchase order was sent. No stock moves.",
  },
  PENDING: {
    label: "Pending",
    className: "border-amber-200 bg-amber-500/10 text-amber-600",
    hint: "Waiting for the goods. No stock moves.",
  },
  PARTIAL: {
    label: "Partial",
    className: "border-blue-200 bg-blue-500/10 text-blue-600",
    hint: "Only the received quantity enters stock.",
  },
  RECEIVED: {
    label: "Received",
    className: "border-green-200 bg-green-500/10 text-green-600",
    hint: "The full quantity enters stock.",
  },
};

export const PAYMENT_STATUS: Record<PurchasePaymentStatus, { label: string; className: string }> = {
  DUE: { label: "Due", className: "border-red-200 bg-red-500/10 text-red-600" },
  PARTIAL: { label: "Partial", className: "border-amber-200 bg-amber-500/10 text-amber-600" },
  PAID: { label: "Paid", className: "border-green-200 bg-green-500/10 text-green-600" },
};

// Same formulas as the server (blueprint 4.2), for the live preview only
export const calcPurchaseLine = (line: {
  qty: number;
  unitCost: number;
  discount: number;
  taxRate: number;
  taxMethod: "INCLUDED" | "EXCLUDED";
}) => {
  const after = line.unitCost - line.discount;
  if (line.taxMethod === "INCLUDED") {
    const net = (after * 100) / (100 + line.taxRate);
    return { netUnitCost: net, tax: (after - net) * line.qty, total: after * line.qty };
  }
  const tax = ((after * line.taxRate) / 100) * line.qty;
  return { netUnitCost: after, tax, total: after * line.qty + tax };
};

export const calcPurchaseTotals = (
  lines: { qty: number; discount: number; tax: number; total: number }[],
  header: { orderTaxRate: number; orderDiscount: number; shippingCost: number },
) => {
  const totalCost = lines.reduce((s, l) => s + l.total, 0);
  const orderTax = ((totalCost - header.orderDiscount) * header.orderTaxRate) / 100;
  return {
    totalQty: lines.reduce((s, l) => s + l.qty, 0),
    totalDiscount: lines.reduce((s, l) => s + l.discount * l.qty, 0),
    totalTax: lines.reduce((s, l) => s + l.tax, 0),
    totalCost,
    orderTax,
    grandTotal: totalCost + orderTax + header.shippingCost - header.orderDiscount,
  };
};

// Downloads rows as a CSV file (opens fine in Excel)
export const downloadCsv = (filename: string, rows: Record<string, unknown>[]) => {
  if (rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const escape = (value: unknown) => {
    const text = value === null || value === undefined ? "" : String(value);
    return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const csv = [headers.join(","), ...rows.map((row) => headers.map((h) => escape(row[h])).join(","))].join("\r\n");
  const blob = new Blob([`﻿${csv}`], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename.endsWith(".csv") ? filename : `${filename}.csv`;
  a.click();
  URL.revokeObjectURL(url);
};

export const fmtDate = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "—";

// "@db.Date" values (attendance, leave) are UTC midnight of the calendar day
export const fmtCalendarDate = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" }) : "—";
