"use client";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { searchWarehouseItems } from "@/services/inventory.services";
import { IStockItem } from "@/types/inventory.types";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Package, Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { itemLabel } from "./inventoryUtils";

// Search products / variants and pick one. Shows stock in `warehouseId`.
// inStockOnly hides items the warehouse doesn't hold (e.g. transfer source).
export default function StockItemPicker({
  warehouseId,
  inStockOnly = false,
  onPick,
  excludeKeys = [],
  placeholder = "Search product by name or SKU...",
}: {
  warehouseId: string;
  inStockOnly?: boolean;
  onPick: (item: IStockItem) => void;
  excludeKeys?: string[];
  placeholder?: string;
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
    queryKey: ["warehouse-items", warehouseId, debounced, inStockOnly],
    queryFn: async () => (await searchWarehouseItems(warehouseId, debounced, inStockOnly)).data ?? [],
    enabled: open && !!warehouseId,
  });

  const visible = items.filter((i) => !excludeKeys.includes(`${i.productId}:${i.variantId ?? ""}`));

  if (!warehouseId) {
    return (
      <div className="rounded-lg border border-dashed px-3 py-2.5 text-sm text-muted-foreground">
        Choose the warehouse first to add products.
      </div>
    );
  }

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
        placeholder={placeholder}
        className="pl-9"
      />
      {isFetching && (
        <Loader2 className="absolute right-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />
      )}

      {open && (
        <div className="absolute z-50 mt-1 max-h-72 w-full overflow-y-auto rounded-lg border bg-popover shadow-lg">
          {visible.length === 0 ? (
            <p className="px-3 py-4 text-center text-sm text-muted-foreground">
              {isFetching ? "Searching..." : inStockOnly ? "No matching products in stock here." : "No matching products."}
            </p>
          ) : (
            visible.map((item) => (
              <button
                key={`${item.productId}:${item.variantId ?? ""}`}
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
                <span className={cn("shrink-0 text-xs font-semibold", item.qty > 0 ? "text-foreground" : "text-muted-foreground")}>
                  {item.qty} here
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
