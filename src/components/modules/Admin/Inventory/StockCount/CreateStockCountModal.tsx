"use client";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { getBrands } from "@/services/brand.services";
import { getAllCategories } from "@/services/category.services";
import { createStockCount } from "@/services/inventory.services";
import { StockCountType } from "@/types/inventory.types";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import WarehouseSelect from "../WarehouseSelect";

const CheckList = ({
  label,
  options,
  selected,
  onChange,
}: {
  label: string;
  options: { id: string; name: string }[];
  selected: string[];
  onChange: (ids: string[]) => void;
}) => (
  <div className="space-y-1.5">
    <Label>{label}</Label>
    <div className="max-h-40 space-y-1 overflow-y-auto rounded-lg border p-2">
      {options.length === 0 ? (
        <p className="text-xs text-muted-foreground">None</p>
      ) : (
        options.map((o) => (
          <label key={o.id} className="flex cursor-pointer items-center gap-2 text-sm">
            <Checkbox
              checked={selected.includes(o.id)}
              onCheckedChange={(v) => onChange(v ? [...selected, o.id] : selected.filter((id) => id !== o.id))}
            />
            {o.name}
          </label>
        ))
      )}
    </div>
  </div>
);

export default function CreateStockCountModal() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [warehouseId, setWarehouseId] = useState("");
  const [type, setType] = useState<StockCountType>("FULL");
  const [categoryIds, setCategoryIds] = useState<string[]>([]);
  const [brandIds, setBrandIds] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const { data: categories = [] } = useQuery({
    queryKey: ["categories", "stock-count"],
    queryFn: async () => (await getAllCategories({ limit: "500" })).data ?? [],
    enabled: open && type === "PARTIAL",
  });
  const { data: brands = [] } = useQuery({
    queryKey: ["brands", "all"],
    queryFn: () => getBrands(true),
    enabled: open && type === "PARTIAL",
  });

  const reset = () => {
    setWarehouseId("");
    setType("FULL");
    setCategoryIds([]);
    setBrandIds([]);
    setNote("");
  };

  const handleCreate = async () => {
    if (!warehouseId) return toast.error("Choose a warehouse");
    if (type === "PARTIAL" && categoryIds.length === 0 && brandIds.length === 0) {
      return toast.error("Choose at least one category or brand for a partial count");
    }
    setSaving(true);
    try {
      const result = await createStockCount({
        warehouseId,
        type,
        ...(type === "PARTIAL" && { categoryIds, brandIds }),
        note: note.trim() || null,
      });
      if (!result.success) {
        toast.error(result.message);
        return;
      }
      toast.success(result.message);
      void queryClient.invalidateQueries({ queryKey: ["stock-counts"] });
      setOpen(false);
      reset();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) reset();
      }}
    >
      <DialogTrigger asChild>
        <Button size="sm" className="gap-1.5 shadow-md">
          <Plus className="size-4" /> New Stock Count
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] w-[calc(100vw-1.5rem)] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>New Stock Count</DialogTitle>
          <DialogDescription>
            Takes a snapshot of the expected stock. You download it as a CSV, count the shelves, fill in
            &quot;Counted&quot; and upload it back.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>Warehouse *</Label>
            <WarehouseSelect value={warehouseId} onChange={setWarehouseId} />
          </div>

          <div className="space-y-1.5">
            <Label>What to count</Label>
            <div className="grid grid-cols-2 gap-2">
              {(["FULL", "PARTIAL"] as StockCountType[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  className={cn(
                    "rounded-lg border p-3 text-left text-sm transition-colors",
                    type === t ? "border-primary bg-primary/5" : "hover:bg-accent",
                  )}
                >
                  <p className="font-semibold">{t === "FULL" ? "Full count" : "Partial count"}</p>
                  <p className="text-xs text-muted-foreground">
                    {t === "FULL" ? "Everything in the warehouse" : "Only some categories / brands"}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {type === "PARTIAL" && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <CheckList label="Categories" options={categories} selected={categoryIds} onChange={setCategoryIds} />
              <CheckList label="Brands" options={brands} selected={brandIds} onChange={setBrandIds} />
            </div>
          )}

          <div className="space-y-1.5">
            <Label>Note</Label>
            <Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional" />
          </div>

          <Button className="w-full" onClick={handleCreate} disabled={saving}>
            {saving && <Loader2 className="mr-2 size-4 animate-spin" />}
            Create Count
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
