"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getTransferById, updateTransferStatus } from "@/services/inventory.services";
import { ITransfer, TransferStatus } from "@/types/inventory.types";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { CheckCircle2, Loader2, Printer, Truck } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { formatTaka, itemLabel, TRANSFER_STATUS } from "../inventoryUtils";

const escapeHtml = (value: unknown) =>
  String(value ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

const printTransfer = (t: ITransfer) => {
  const rows = (t.items ?? [])
    .map(
      (i) => `<tr><td>${escapeHtml(itemLabel({ name: i.product.name, combination: i.variant?.combination }))}</td>
      <td>${escapeHtml(i.variant?.sku ?? i.product.sku ?? "")}</td><td class="r">${i.qty}</td>
      <td class="r">${formatTaka(i.netUnitCost)}</td><td class="r">${formatTaka(i.tax)}</td><td class="r">${formatTaka(i.total)}</td></tr>`,
    )
    .join("");
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(t.referenceNo)}</title>
<style>body{font-family:Arial,sans-serif;font-size:12px;margin:24px;color:#111}h1{font-size:18px;margin:0}
.meta{margin:8px 0 16px;color:#444;line-height:1.6}table{width:100%;border-collapse:collapse}
th,td{border:1px solid #ccc;padding:6px 8px;text-align:left}th{background:#f3f3f3}.r{text-align:right}</style></head><body>
<h1>Stock Transfer ${escapeHtml(t.referenceNo)}</h1>
<div class="meta">Date: ${format(new Date(t.date), "MMM d, yyyy")} · Status: ${TRANSFER_STATUS[t.status].label}<br>
From: <b>${escapeHtml(t.fromWarehouse.name)}</b> → To: <b>${escapeHtml(t.toWarehouse.name)}</b>
${t.note ? `<br>Note: ${escapeHtml(t.note)}` : ""}</div>
<table><thead><tr><th>Product</th><th>SKU</th><th class="r">Qty</th><th class="r">Unit cost</th><th class="r">Tax</th><th class="r">Total</th></tr></thead>
<tbody>${rows}</tbody><tfoot>
<tr><td colspan="5" class="r">Shipping</td><td class="r">${formatTaka(t.shippingCost)}</td></tr>
<tr><td colspan="5" class="r"><b>Grand total</b></td><td class="r"><b>${formatTaka(t.grandTotal)}</b></td></tr></tfoot></table>
<p style="margin-top:40px">Sent by: ____________________ &nbsp;&nbsp;&nbsp; Received by: ____________________</p></body></html>`;
  const win = window.open("", "_blank");
  if (!win) return toast.error("Allow pop-ups to print");
  win.document.write(html);
  win.document.close();
  win.focus();
  win.print();
};

export default function TransferViewDialog({
  transferId,
  onOpenChange,
}: {
  transferId: string | null;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["transfers", "detail", transferId],
    queryFn: () => getTransferById(transferId!),
    enabled: Boolean(transferId),
  });
  const transfer = data?.data;

  const changeStatus = async (status: TransferStatus) => {
    if (!transfer) return;
    setBusy(true);
    try {
      const result = await updateTransferStatus(transfer.id, status);
      if (!result.success) {
        toast.error(result.message);
        return;
      }
      toast.success(result.message);
      void queryClient.invalidateQueries({ queryKey: ["transfers"] });
      void queryClient.invalidateQueries({ queryKey: ["warehouses"] });
      void queryClient.invalidateQueries({ queryKey: ["warehouse"] });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={Boolean(transferId)} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] w-[calc(100vw-1.5rem)] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{transfer ? `Transfer ${transfer.referenceNo}` : "Transfer"}</DialogTitle>
          <DialogDescription>
            {transfer
              ? `${transfer.fromWarehouse.name} → ${transfer.toWarehouse.name} · ${format(new Date(transfer.date), "MMM d, yyyy")}`
              : "Loading..."}
          </DialogDescription>
        </DialogHeader>

        {isLoading || !transfer ? (
          <div className="flex h-32 items-center justify-center">
            <Loader2 className="size-6 animate-spin text-primary" />
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className={TRANSFER_STATUS[transfer.status].className}>
                {TRANSFER_STATUS[transfer.status].label}
              </Badge>
              <span className="text-xs text-muted-foreground">{TRANSFER_STATUS[transfer.status].hint}</span>
              <div className="ml-auto flex gap-2">
                {transfer.status === "PENDING" && (
                  <Button size="sm" variant="secondary" className="gap-1.5" disabled={busy} onClick={() => changeStatus("SENT")}>
                    <Truck className="size-4" /> Mark sent
                  </Button>
                )}
                {transfer.status !== "COMPLETED" && (
                  <Button size="sm" className="gap-1.5" disabled={busy} onClick={() => changeStatus("COMPLETED")}>
                    {busy ? <Loader2 className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />} Mark received
                  </Button>
                )}
                <Button size="sm" variant="outline" className="gap-1.5" onClick={() => printTransfer(transfer)}>
                  <Printer className="size-4" /> Print
                </Button>
              </div>
            </div>

            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-left text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2">Product</th>
                    <th className="px-3 py-2 text-right">Qty</th>
                    <th className="px-3 py-2 text-right">Unit cost</th>
                    <th className="px-3 py-2 text-right">Tax</th>
                    <th className="px-3 py-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {(transfer.items ?? []).map((item) => (
                    <tr key={item.id} className="border-t">
                      <td className="px-3 py-2">
                        <p className="font-medium">
                          {itemLabel({ name: item.product.name, combination: item.variant?.combination })}
                        </p>
                        <p className="font-mono text-xs text-muted-foreground">
                          {item.variant?.sku ?? item.product.sku ?? "No SKU"}
                        </p>
                      </td>
                      <td className="px-3 py-2 text-right">{item.qty}</td>
                      <td className="px-3 py-2 text-right">{formatTaka(item.netUnitCost)}</td>
                      <td className="px-3 py-2 text-right">{formatTaka(item.tax)}</td>
                      <td className="px-3 py-2 text-right font-semibold">{formatTaka(item.total)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="border-t bg-muted/30">
                  <tr>
                    <td colSpan={4} className="px-3 py-1.5 text-right">Shipping</td>
                    <td className="px-3 py-1.5 text-right">{formatTaka(transfer.shippingCost)}</td>
                  </tr>
                  <tr>
                    <td colSpan={4} className="px-3 py-1.5 text-right font-bold">Grand total</td>
                    <td className="px-3 py-1.5 text-right font-bold">{formatTaka(transfer.grandTotal)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
            {transfer.note && <p className="text-sm text-muted-foreground">Note: {transfer.note}</p>}
            <p className="text-xs text-muted-foreground">
              Created by {transfer.createdBy?.name ?? "—"} on {format(new Date(transfer.createdAt), "MMM d, yyyy h:mm a")}
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
