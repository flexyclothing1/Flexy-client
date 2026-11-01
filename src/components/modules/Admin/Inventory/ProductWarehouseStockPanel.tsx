"use client";

import { getProductWarehouseStock } from "@/services/inventory.services";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Warehouse } from "lucide-react";

// "Stock by warehouse" on the product edit form
export default function ProductWarehouseStockPanel({ productId }: { productId: string }) {
  const { data, isLoading } = useQuery({
    queryKey: ["warehouse", "product-stock", productId],
    queryFn: () => getProductWarehouseStock(productId),
  });
  const stock = data?.data;

  return (
    <div className="space-y-3 rounded-xl border bg-muted/20 p-4">
      <div>
        <h4 className="flex items-center gap-2 font-semibold">
          <Warehouse className="size-4 text-primary" /> Stock by warehouse
        </h4>
        <p className="text-xs text-muted-foreground">
          The quantity on this form is the total. Raising it adds to the default warehouse; lowering it takes from the
          default warehouse first. Use Transfers to move stock between warehouses.
        </p>
      </div>

      {isLoading ? (
        <Loader2 className="size-5 animate-spin text-primary" />
      ) : !stock ? (
        <p className="text-sm text-muted-foreground">{data?.message || "Could not load warehouse stock."}</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border bg-background">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left text-xs uppercase text-muted-foreground">
              <tr>
                {stock.lines.some((l) => l.combination) && <th className="px-3 py-2">Variant</th>}
                {stock.warehouses.map((w) => (
                  <th key={w.id} className="px-3 py-2 text-right">
                    {w.name}
                    {w.isDefault && " ★"}
                  </th>
                ))}
                <th className="px-3 py-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {stock.lines.map((line) => (
                <tr key={line.variantId ?? "simple"} className="border-t">
                  {line.combination && <td className="px-3 py-2 font-medium">{line.combination}</td>}
                  {line.stocks.map((s) => (
                    <td key={s.warehouseId} className="px-3 py-2 text-right">
                      {s.qty}
                    </td>
                  ))}
                  <td className="px-3 py-2 text-right font-bold">{line.total}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
