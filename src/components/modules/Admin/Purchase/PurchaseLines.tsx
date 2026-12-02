"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { searchPurchaseProducts } from "@/services/erp.services";
import { IPurchaseItem, IPurchaseProductItem, TaxMethod } from "@/types/erp.types";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Package, Search, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { calcPurchaseLine, formatTaka, itemLabel, n, toDateInput } from "../Erp/erpUtils";

export interface DocLine {
  productId: string;
  variantId: string | null;
  name: string;
  combination: string | null;
  code: string | null;
  stock: number | null; // stock in the warehouse when picked
  qty: string;
  received: string;
  unitCost: string;
  discount: string;
  taxRate: string;
  taxMethod: TaxMethod;
  expireDate: string;
}

export const lineKey = (l: { productId: string; variantId: string | null }) => `${l.productId}:${l.variantId ?? ""}`;

export const computeLine = (l: DocLine) =>
  calcPurchaseLine({ qty: n(l.qty), unitCost: n(l.unitCost), discount: n(l.discount), taxRate: n(l.taxRate), taxMethod: l.taxMethod });

export const newLine = (item: IPurchaseProductItem): DocLine => ({
  productId: item.productId,
  variantId: item.variantId,
  name: item.name,
  combination: item.combination,
  code: item.code,
  stock: item.qty,
  qty: "1",
  received: "0",
  unitCost: String(item.cost ?? 0),
  discount: "0",
  taxRate: String(item.taxRate ?? 0),
  taxMethod: item.taxMethod ?? "EXCLUDED",
  expireDate: "",
});

export const linesFromItems = (items: (Omit<IPurchaseItem, "received" | "expireDate"> & Partial<Pick<IPurchaseItem, "received" | "expireDate">>)[]): DocLine[] =>
  items.map((i) => ({
    productId: i.productId,
    variantId: i.variantId,
    name: i.product.name,
    combination: i.variant?.combination ?? null,
    code: i.variant?.sku ?? i.product.sku,
    stock: null,
    qty: String(i.qty),
    received: String(i.received ?? 0),
    unitCost: String(Number(i.unitCost)),
    discount: String(Number(i.discount)),
    taxRate: String(Number(i.taxRate)),
    taxMethod: i.taxMethod,
    expireDate: i.expireDate ? toDateInput(i.expireDate) : "",
  }));

export const linesToPayload = (lines: DocLine[], withReceived: boolean, withExpiry: boolean) =>
  lines.map((l) => ({
    productId: l.productId,
    variantId: l.variantId,
    qty: n(l.qty),
    ...(withReceived && { received: n(l.received) }),
    unitCost: n(l.unitCost),
    discount: n(l.discount),
    taxRate: n(l.taxRate),
    taxMethod: l.taxMethod,
    ...(withExpiry && { expireDate: l.expireDate || null }),
  }));

export const validateLines = (lines: DocLine[], withReceived: boolean) => {
  if (lines.length === 0) return "Add at least one product";
  for (const l of lines) {
    if (!Number.isInteger(n(l.qty)) || n(l.qty) <= 0) return `Enter a whole quantity above 0 for ${itemLabel(l)}`;
    if (n(l.discount) > n(l.unitCost)) return `The discount on ${itemLabel(l)} is larger than its cost`;
    if (withReceived && (!Number.isInteger(n(l.received)) || n(l.received) < 0 || n(l.received) > n(l.qty))) {
      return `Received for ${itemLabel(l)} must be a whole number between 0 and ${l.qty}`;
    }
  }
  return null;
};

// Search any product (variants are their own rows) to add as a line
export function PurchaseProductPicker({
  warehouseId,
  onPick,
  excludeKeys,
}: {
  warehouseId?: string;
  onPick: (item: IPurchaseProductItem) => void;
  excludeKeys: string[];
}) {
  const [term, setTerm] = useState("");
  const [debounced, setDebounced] = useState("");
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(term.trim()), 350);
    return () => clearTimeout(id);
  }, [term]);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const { data: items = [], isFetching } = useQuery({
    queryKey: ["purchase-products", debounced, warehouseId ?? ""],
    queryFn: async () => (await searchPurchaseProducts(debounced, warehouseId)).data ?? [],
    enabled: open,
  });
  const visible = items.filter((i) => !excludeKeys.includes(lineKey(i)));

  return (
    <div ref={boxRef} className="relative">
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        value={term}
        onChange={(e) => {
          setTerm(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        placeholder="Search product by name or SKU / barcode..."
        className="pl-9"
      />
      {isFetching && <Loader2 className="absolute right-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />}
      {open && (
        <div className="absolute z-50 mt-1 max-h-72 w-full overflow-y-auto rounded-lg border bg-popover shadow-lg">
          {visible.length === 0 ? (
            <p className="px-3 py-4 text-center text-sm text-muted-foreground">{isFetching ? "Searching..." : "No matching products."}</p>
          ) : (
            visible.map((item) => (
              <button
                key={lineKey(item)}
                type="button"
                onClick={() => {
                  onPick(item);
                  setTerm("");
                  setOpen(false);
                }}
                className="flex w-full items-center gap-3 px-3 py-2 text-left text-sm hover:bg-accent"
              >
                <div className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted">
                  {item.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.image} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <Package className="size-4 text-muted-foreground" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{itemLabel(item)}</p>
                  <p className="truncate font-mono text-xs text-muted-foreground">{item.code || "No SKU"}</p>
                </div>
                <span className="shrink-0 text-xs text-muted-foreground">
                  cost {formatTaka(item.cost)} · {item.qty} in stock
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}

// Line table shared by the purchase and purchase-return forms
export function PurchaseLinesTable({
  lines,
  setLines,
  showReceived,
  showExpiry,
  stockLimit = false,
}: {
  lines: DocLine[];
  setLines: (updater: (prev: DocLine[]) => DocLine[]) => void;
  showReceived: boolean;
  showExpiry: boolean;
  // Returns cannot send back more than the warehouse holds
  stockLimit?: boolean;
}) {
  const update = (index: number, patch: Partial<DocLine>) =>
    setLines((prev) => prev.map((l, i) => (i === index ? { ...l, ...patch } : l)));
  const cols = 8 + (showReceived ? 1 : 0) + (showExpiry ? 1 : 0);

  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full min-w-[980px] text-sm">
        <thead className="bg-muted/50 text-left text-xs uppercase text-muted-foreground">
          <tr>
            <th className="px-3 py-2">Product</th>
            <th className="w-20 px-2 py-2">Qty</th>
            {showReceived && <th className="w-20 px-2 py-2">Received</th>}
            <th className="w-28 px-2 py-2">Unit cost</th>
            <th className="w-24 px-2 py-2">Discount</th>
            <th className="w-20 px-2 py-2">Tax %</th>
            <th className="w-28 px-2 py-2">Tax method</th>
            {showExpiry && <th className="w-36 px-2 py-2">Expiry</th>}
            <th className="w-28 px-2 py-2 text-right">Total</th>
            <th className="w-10 px-2 py-2" />
          </tr>
        </thead>
        <tbody>
          {lines.length === 0 ? (
            <tr>
              <td colSpan={cols} className="px-3 py-8 text-center text-muted-foreground">
                No products yet. Search above to add them.
              </td>
            </tr>
          ) : (
            lines.map((line, index) => {
              const { tax, total, netUnitCost } = computeLine(line);
              const over = stockLimit && line.stock !== null && n(line.qty) > line.stock;
              return (
                <tr key={lineKey(line)} className="border-t align-top">
                  <td className="px-3 py-2">
                    <p className="font-medium">{itemLabel(line)}</p>
                    <p className="text-xs text-muted-foreground">
                      <span className="font-mono">{line.code || "No SKU"}</span>
                      {line.stock !== null && ` · ${line.stock} in stock`} · net {formatTaka(netUnitCost)} · tax {formatTaka(tax)}
                    </p>
                  </td>
                  <td className="px-2 py-2">
                    <Input
                      type="number"
                      min="1"
                      step="1"
                      value={line.qty}
                      onChange={(e) => update(index, { qty: e.target.value })}
                      className={cn("h-9", over && "border-destructive")}
                    />
                  </td>
                  {showReceived && (
                    <td className="px-2 py-2">
                      <Input type="number" min="0" step="1" value={line.received} onChange={(e) => update(index, { received: e.target.value })} className="h-9" />
                    </td>
                  )}
                  <td className="px-2 py-2">
                    <Input type="number" min="0" step="any" value={line.unitCost} onChange={(e) => update(index, { unitCost: e.target.value })} className="h-9" />
                  </td>
                  <td className="px-2 py-2">
                    <Input type="number" min="0" step="any" value={line.discount} onChange={(e) => update(index, { discount: e.target.value })} className="h-9" />
                  </td>
                  <td className="px-2 py-2">
                    <Input type="number" min="0" max="100" step="any" value={line.taxRate} onChange={(e) => update(index, { taxRate: e.target.value })} className="h-9" />
                  </td>
                  <td className="px-2 py-2">
                    <Select value={line.taxMethod} onValueChange={(v) => update(index, { taxMethod: v as TaxMethod })}>
                      <SelectTrigger className="h-9">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="EXCLUDED">Exclusive</SelectItem>
                        <SelectItem value="INCLUDED">Inclusive</SelectItem>
                      </SelectContent>
                    </Select>
                  </td>
                  {showExpiry && (
                    <td className="px-2 py-2">
                      <Input type="date" value={line.expireDate} onChange={(e) => update(index, { expireDate: e.target.value })} className="h-9" />
                    </td>
                  )}
                  <td className="px-2 py-2 text-right font-semibold">{formatTaka(total)}</td>
                  <td className="px-2 py-2">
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
  );
}
