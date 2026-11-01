"use client";

import { IStockSummary } from "@/types/inventory.types";
import { formatQty, formatTaka } from "./inventoryUtils";

// Warehouse stock report cards (one warehouse or all)
export default function StockSummaryCards({ summary }: { summary?: IStockSummary }) {
  const cards = [
    { label: "Items in stock", value: summary ? formatQty(summary.items) : "—" },
    { label: "Total pieces", value: summary ? formatQty(summary.totalQty) : "—" },
    { label: "Stock value (cost)", value: summary ? formatTaka(summary.costValue) : "—" },
    { label: "Stock value (sell price)", value: summary ? formatTaka(summary.priceValue) : "—" },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {cards.map((card) => (
        <div key={card.label} className="rounded-xl border bg-card p-4 shadow-sm">
          <p className="text-xs font-medium text-muted-foreground">{card.label}</p>
          <p className="mt-1 text-lg font-bold">{card.value}</p>
        </div>
      ))}
    </div>
  );
}
