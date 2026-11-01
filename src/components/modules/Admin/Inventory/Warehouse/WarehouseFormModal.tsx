"use client";

import AppField from "@/components/shared/form/AppField";
import AppSubmitButton from "@/components/shared/form/AppSubmitButton";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { createWarehouse, updateWarehouse } from "@/services/inventory.services";
import { IWarehouse } from "@/types/inventory.types";
import { useForm } from "@tanstack/react-form";
import { useQueryClient } from "@tanstack/react-query";
import { Warehouse } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

const fieldSchemas = {
  name: z.string().trim().min(1, "Name is required").max(100, "Name is too long"),
  phone: z.string().trim().max(30, "Phone is too long"),
  email: z.string().trim().refine((v) => v === "" || z.email().safeParse(v).success, "Invalid email address"),
  address: z.string().trim().min(1, "Address is required").max(300, "Address is too long"),
};

// Mount only while open so state starts from `warehouse` each time
export default function WarehouseFormModal({
  open,
  onOpenChange,
  warehouse,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  warehouse?: IWarehouse | null;
}) {
  const isEdit = Boolean(warehouse);
  const queryClient = useQueryClient();
  const [isDefault, setIsDefault] = useState(warehouse?.isDefault ?? false);

  const form = useForm({
    defaultValues: {
      name: warehouse?.name ?? "",
      phone: warehouse?.phone ?? "",
      email: warehouse?.email ?? "",
      address: warehouse?.address ?? "",
    },
    onSubmit: async ({ value }) => {
      const payload = {
        name: value.name.trim(),
        phone: value.phone.trim() || null,
        email: value.email.trim() || null,
        address: value.address.trim(),
        // Only ever switch the default on; it moves off the old one automatically
        ...(isDefault && !warehouse?.isDefault && { isDefault: true }),
      };
      const result = warehouse ? await updateWarehouse(warehouse.id, payload) : await createWarehouse(payload);
      if (!result.success) {
        toast.error(result.message);
        return;
      }
      toast.success(isEdit ? "Warehouse updated" : "Warehouse added");
      void queryClient.invalidateQueries({ queryKey: ["warehouses"] });
      void queryClient.invalidateQueries({ queryKey: ["warehouse"] });
      onOpenChange(false);
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-1.5rem)] max-w-lg" onInteractOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Warehouse className="size-5 text-primary" />
            {isEdit ? "Edit Warehouse" : "Add Warehouse"}
          </DialogTitle>
          <DialogDescription>A physical place where you keep stock: a store, godown or office.</DialogDescription>
        </DialogHeader>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            e.stopPropagation();
            form.handleSubmit();
          }}
          className="space-y-4"
        >
          <form.Field name="name" validators={{ onChange: fieldSchemas.name }}>
            {(field) => <AppField field={field} label="Name *" placeholder="e.g. Dhanmondi Store" />}
          </form.Field>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <form.Field name="phone" validators={{ onChange: fieldSchemas.phone }}>
              {(field) => <AppField field={field} label="Phone" placeholder="Optional" />}
            </form.Field>
            <form.Field name="email" validators={{ onChange: fieldSchemas.email }}>
              {(field) => <AppField field={field} type="email" label="Email" placeholder="Optional" />}
            </form.Field>
          </div>
          <form.Field name="address" validators={{ onChange: fieldSchemas.address }}>
            {(field) => <AppField field={field} label="Address *" placeholder="House, road, area, city" />}
          </form.Field>

          <label className="flex cursor-pointer items-start gap-2 text-sm">
            <Checkbox
              checked={isDefault}
              disabled={warehouse?.isDefault}
              onCheckedChange={(v) => setIsDefault(v === true)}
              className="mt-0.5"
            />
            <span>
              <span className="font-medium">Default warehouse</span>
              <span className="block text-xs text-muted-foreground">
                {warehouse?.isDefault
                  ? "This is the default. To change it, make another warehouse the default."
                  : "Online orders and POS sales take stock from here first. Only one warehouse is the default."}
              </span>
            </span>
          </label>

          <DialogFooter className="pt-2">
            <form.Subscribe selector={(s) => s.isSubmitting}>
              {(isSubmitting) => (
                <>
                  <DialogClose asChild>
                    <Button type="button" variant="outline" disabled={isSubmitting}>
                      Cancel
                    </Button>
                  </DialogClose>
                  <AppSubmitButton isPending={isSubmitting} pendingLabel="Saving..." className="w-auto">
                    {isEdit ? "Save Changes" : "Add Warehouse"}
                  </AppSubmitButton>
                </>
              )}
            </form.Subscribe>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
