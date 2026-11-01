"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { getStockCountDifferences } from "@/services/inventory.services";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Loader2, SlidersVertical } from "lucide-react";
import Link from "next/link";
import { formatTaka, itemLabel } from "../inventoryUtils";

// Expected vs counted for the rows that differ; leads to a prefilled adjustment
export default function StockCountDifferencesDialog({
  stockCountId,
  onOpenChange,
}: {
  stockCountId: string | null;
  onOpenChange: (open: boolean) => void;
}) {
  const { data, isLoading } = useQuery({
    queryKey: ["stock-counts", "differences", stockCountId],
    queryFn: () => getStockCountDifferences(stockCountId!),
    enabled: Boolean(stockCountId),
  });
  const result = data?.data;

  return (
    <Dialog open={Boolean(stockCountId)} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] w-[calc(100vw-1.5rem)] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Count differences {result?.stockCount ? `· ${result.stockCount.referenceNo}` : ""}</DialogTitle>
          <DialogDescription>
            Difference = counted − expected. An empty Counted cell counts as 0. Items missing from the uploaded file
            are left out.
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="flex h-32 items-center justify-center">
            <Loader2 className="size-6 animate-spin text-primary" />
          </div>
        ) : !data?.success || !result ? (
          <p className="text-sm text-muted-foreground">{data?.message || "Could not load the differences."}</p>
        ) : (
          <div className="space-y-4">
            <p className="text-sm">
              Counted <b>{result.countedItems}</b> of {result.totalItems} items.
              {result.unmatchedRows.length > 0 && (
                <span className="text-amber-600">
                  {" "}
                  Rows {result.unmatchedRows.join(", ")} of the file did not match any item and were ignored.
                </span>
              )}
            </p>

            {result.rows.length === 0 ? (
              <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed p-8 text-center">
                <CheckCircle2 className="size-8 text-green-600" />
                <p className="font-semibold">Everything matches</p>
                <p className="text-sm text-muted-foreground">The count is settled; no adjustment needed.</p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto rounded-lg border">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/50 text-left text-xs uppercase text-muted-foreground">
                      <tr>
                        <th className="px-3 py-2">Product</th>
                        <th className="px-3 py-2 text-right">Expected</th>
                        <th className="px-3 py-2 text-right">Counted</th>
                        <th className="px-3 py-2 text-right">Difference</th>
                        <th className="px-3 py-2 text-right">Cost impact</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.rows.map((r) => (
                        <tr key={`${r.productId}:${r.variantId ?? ""}`} className="border-t">
                          <td className="px-3 py-2">
                            <p className="font-medium">{itemLabel({ name: r.name, combination: r.variant })}</p>
                            <p className="font-mono text-xs text-muted-foreground">{r.code || "No SKU"}</p>
                          </td>
                          <td className="px-3 py-2 text-right">{r.expected}</td>
                          <td className="px-3 py-2 text-right">{r.counted}</td>
                          <td
                            className={cn(
                              "px-3 py-2 text-right font-bold",
                              r.difference > 0 ? "text-green-600" : "text-red-600",
                            )}
                          >
                            {r.difference > 0 ? `+${r.difference}` : r.difference}
                          </td>
                          <td className="px-3 py-2 text-right">{formatTaka(r.costImpact)}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="border-t bg-muted/30">
                      <tr>
                        <td colSpan={4} className="px-3 py-2 text-right font-bold">Total cost impact</td>
                        <td className="px-3 py-2 text-right font-bold">{formatTaka(result.totalCostImpact)}</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>

                {result.stockCount?.isAdjusted ? (
                  <p className="text-sm text-muted-foreground">An adjustment has already been made for this count.</p>
                ) : (
                  <Button asChild className="w-full gap-2">
                    <Link href={`/admin/dashboard/adjustments/add?stockCountId=${stockCountId}`}>
                      <SlidersVertical className="size-4" /> Create adjustment from these differences
                    </Link>
                  </Button>
                )}
              </>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
