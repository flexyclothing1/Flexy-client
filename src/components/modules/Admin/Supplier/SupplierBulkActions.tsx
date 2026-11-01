"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { CheckSquare, Loader2, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { bulkDeleteSuppliers } from "@/services/supplier.services";
import { confirmAction } from "@/lib/confirmAction";

// Shown above the supplier list while suppliers are selected
export default function SupplierBulkActions({
  selectedIds,
  onClear,
}: {
  selectedIds: string[];
  onClear: () => void;
}) {
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const count = selectedIds.length;
  if (count === 0) return null;

  const plural = count === 1 ? "supplier" : "suppliers";

  const handleDeactivate = async () => {
    const ok = await confirmAction({
      title: `Deactivate ${count} ${plural}?`,
      text: "They will be hidden from lists and dropdowns. Past purchases keep their supplier.",
      confirmText: "Deactivate",
    });
    if (!ok) return;
    setBusy(true);
    try {
      const result = await bulkDeleteSuppliers(selectedIds);
      if (!result.success) {
        toast.error(result.message || "Something went wrong");
        return;
      }
      toast.success(result.message);
      void queryClient.invalidateQueries({ queryKey: ["suppliers"] });
      onClear();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mb-4 flex flex-col gap-3 rounded-xl border border-primary/30 bg-primary/5 p-3 sm:flex-row sm:items-center">
      <div className="flex items-center gap-2 font-semibold">
        <CheckSquare className="size-4 text-primary" />
        {count} {plural} selected
        {busy && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
      </div>

      <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
        <Button
          size="sm"
          variant="destructive"
          disabled={busy}
          onClick={handleDeactivate}
          className="h-9 gap-1.5"
        >
          <Trash2 className="size-4" /> Deactivate
        </Button>

        <Button size="sm" variant="ghost" onClick={onClear} disabled={busy} className="h-9 gap-1.5">
          <X className="size-4" /> Clear
        </Button>
      </div>
    </div>
  );
}
