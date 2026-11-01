import { StockMoveType, TransferStatus } from "@/types/inventory.types";

export const formatTaka = (value: string | number) =>
  `৳${Number(value || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const formatQty = (value: number) => Number(value || 0).toLocaleString("en-US");

// Today in Bangladesh time, as YYYY-MM-DD (the server's business day)
export const todayInput = () => new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString().slice(0, 10);

// Stored business date (start of day, UTC+6) -> YYYY-MM-DD
export const toDateInput = (iso: string) =>
  new Date(new Date(iso).getTime() + 6 * 60 * 60 * 1000).toISOString().slice(0, 10);

export const TRANSFER_STATUS: Record<TransferStatus, { label: string; className: string; hint: string }> = {
  PENDING: {
    label: "Pending",
    className: "border-amber-200 bg-amber-500/10 text-amber-600",
    hint: "Planned only. No stock moves yet.",
  },
  SENT: {
    label: "Sent",
    className: "border-blue-200 bg-blue-500/10 text-blue-600",
    hint: "Stock leaves the source warehouse and is in transit.",
  },
  COMPLETED: {
    label: "Completed",
    className: "border-green-200 bg-green-500/10 text-green-600",
    hint: "Stock leaves the source and arrives at the destination.",
  },
};

export const MOVE_TYPE_LABEL: Record<StockMoveType, string> = {
  OPENING: "Opening stock",
  PURCHASE: "Purchase",
  PURCHASE_RETURN: "Purchase return",
  SALE: "Sale",
  SALE_RETURN: "Sale return / restock",
  TRANSFER_OUT: "Transfer out",
  TRANSFER_IN: "Transfer in",
  ADJUSTMENT_PLUS: "Adjustment (+)",
  ADJUSTMENT_MINUS: "Adjustment (−)",
};

export const SOURCE_LABEL: Record<string, string> = {
  order: "Order",
  "order-cancel": "Order cancelled",
  "order-edit": "Order item edited",
  "order-return": "Order return",
  transfer: "Transfer",
  adjustment: "Adjustment",
  product: "Product form",
  "low-stock": "Low stock page",
  opening: "Opening balance",
};

export const itemLabel = (item: { name: string; combination?: string | null }) =>
  item.combination ? `${item.name} (${item.combination})` : item.name;
