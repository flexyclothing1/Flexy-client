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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { createSupplier, updateSupplier } from "@/services/supplier.services";
import { ISupplier, ISupplierPayload } from "@/types/supplier.types";
import { ISupplierFormData, supplierZodSchema } from "@/zod/supplier.validation";
import { useForm } from "@tanstack/react-form";
import { useQueryClient } from "@tanstack/react-query";
import { Factory, Upload, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

interface SupplierFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  supplier?: ISupplier | null; // present = edit mode
}

type TextFieldName = Exclude<keyof ISupplierFormData, "note">;

// Rendered in a 2-column grid; `wide` spans both columns
const TEXT_FIELDS: {
  name: TextFieldName;
  label: string;
  placeholder?: string;
  type?: "text" | "email" | "number";
  wide?: boolean;
}[] = [
  { name: "companyName", label: "Company Name *", placeholder: "e.g. Apex Footwear Supply" },
  { name: "name", label: "Contact Person *", placeholder: "e.g. Rahim Uddin" },
  { name: "email", label: "Email *", type: "email", placeholder: "supplier@example.com" },
  { name: "phone", label: "Phone *", placeholder: "01XXXXXXXXX" },
  { name: "vatNumber", label: "VAT / BIN Number", placeholder: "Optional" },
  { name: "openingBalance", label: "Opening Balance (৳)", type: "number", placeholder: "0.00" },
  { name: "address", label: "Address *", placeholder: "House, road, area", wide: true },
  { name: "city", label: "City *", placeholder: "e.g. Dhaka" },
  { name: "state", label: "State / Division", placeholder: "Optional" },
  { name: "postalCode", label: "Postal Code", placeholder: "Optional" },
  { name: "country", label: "Country", placeholder: "e.g. Bangladesh" },
];

const toFormValues = (supplier?: ISupplier | null): ISupplierFormData => ({
  name: supplier?.name ?? "",
  companyName: supplier?.companyName ?? "",
  vatNumber: supplier?.vatNumber ?? "",
  email: supplier?.email ?? "",
  phone: supplier?.phone ?? "",
  address: supplier?.address ?? "",
  city: supplier?.city ?? "",
  state: supplier?.state ?? "",
  postalCode: supplier?.postalCode ?? "",
  country: supplier?.country ?? "",
  openingBalance: supplier ? String(Number(supplier.openingBalance)) : "",
  note: supplier?.note ?? "",
});

// Mount only while open (the parent renders it conditionally) so state
// starts from `supplier` every time
export default function SupplierFormModal({
  open,
  onOpenChange,
  supplier,
}: SupplierFormModalProps) {
  const isEdit = Boolean(supplier);
  const queryClient = useQueryClient();

  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(supplier?.image ?? null);
  const [removeImage, setRemoveImage] = useState(false);
  const [sendWelcomeEmail, setSendWelcomeEmail] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    if (!/^image\/(jpeg|png|gif)$/.test(selected.type)) {
      toast.error("Image must be JPG, PNG or GIF");
      return;
    }
    setFile(selected);
    setRemoveImage(false);
    if (preview?.startsWith("blob:")) URL.revokeObjectURL(preview);
    setPreview(URL.createObjectURL(selected));
  };

  const clearImage = () => {
    if (preview?.startsWith("blob:")) URL.revokeObjectURL(preview);
    setFile(null);
    setPreview(null);
    setRemoveImage(Boolean(supplier?.image));
  };

  const form = useForm({
    defaultValues: toFormValues(supplier),
    onSubmit: async ({ value }) => {
      const payload: ISupplierPayload = {
        name: value.name.trim(),
        companyName: value.companyName.trim(),
        vatNumber: value.vatNumber.trim() || null,
        email: value.email.trim(),
        phone: value.phone.trim(),
        address: value.address.trim(),
        city: value.city.trim(),
        state: value.state.trim() || null,
        postalCode: value.postalCode.trim() || null,
        country: value.country.trim() || null,
        openingBalance: value.openingBalance ? Number(value.openingBalance) : 0,
        note: value.note.trim() || null,
        ...(isEdit ? { removeImage } : { sendWelcomeEmail }),
      };

      const formData = new FormData();
      formData.append("data", JSON.stringify(payload));
      if (file) formData.append("image", file);

      const result =
        isEdit && supplier
          ? await updateSupplier(supplier.id, formData)
          : await createSupplier(formData);

      if (!result.success) {
        toast.error(result.message || "Failed to save supplier");
        return;
      }

      // Saved, but the welcome email failed
      const warning = (result.data as { warning?: string } | null)?.warning;
      if (warning) toast.warning(warning);
      else toast.success(isEdit ? "Supplier updated" : "Supplier added");

      void queryClient.invalidateQueries({ queryKey: ["suppliers"] });
      void queryClient.invalidateQueries({ queryKey: ["supplier"] });
      onOpenChange(false);
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-h-[95vh] w-[calc(100vw-1.5rem)] max-w-2xl gap-0 overflow-hidden p-0"
        onInteractOutside={(event) => event.preventDefault()}
      >
        <DialogHeader className="border-b px-6 py-5 pr-14">
          <DialogTitle className="flex items-center gap-2 text-xl font-bold">
            <Factory className="size-5 text-primary" />
            {isEdit ? "Edit Supplier" : "Add Supplier"}
          </DialogTitle>
          <DialogDescription>
            Company name and email must be unique among active suppliers.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            event.stopPropagation();
            form.handleSubmit();
          }}
        >
          <div className="max-h-[calc(95vh-11rem)] space-y-5 overflow-y-auto px-6 py-5">
            <div className="flex items-center gap-4">
              <label className="upload-zone relative flex size-24 shrink-0 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl">
                {preview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={preview} alt="Supplier logo" className="h-full w-full object-cover" />
                ) : (
                  <>
                    <span className="upload-icon mb-1">
                      <Upload className="size-4" />
                    </span>
                    <span className="text-[11px] font-semibold text-primary">Logo / Photo</span>
                  </>
                )}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/gif"
                  className="hidden"
                  onChange={handleFileChange}
                />
              </label>
              <div className="space-y-1 text-sm text-muted-foreground">
                <p>Optional. JPG, PNG or GIF.</p>
                {preview && (
                  <Button type="button" variant="ghost" size="sm" className="h-7 gap-1 px-2" onClick={clearImage}>
                    <X className="size-3.5" /> Remove image
                  </Button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {TEXT_FIELDS.map((config) => (
                <form.Field
                  key={config.name}
                  name={config.name}
                  validators={{ onChange: supplierZodSchema.shape[config.name] }}
                >
                  {(field) => (
                    <AppField
                      field={field}
                      label={config.label}
                      type={config.type}
                      placeholder={config.placeholder}
                      className={cn(config.wide && "sm:col-span-2")}
                    />
                  )}
                </form.Field>
              ))}
            </div>

            <form.Field name="note" validators={{ onChange: supplierZodSchema.shape.note }}>
              {(field) => (
                <div className="space-y-1.5">
                  <Label htmlFor="supplier-note">Note</Label>
                  <Textarea
                    id="supplier-note"
                    rows={3}
                    placeholder="Payment terms, delivery days, anything useful..."
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                  />
                </div>
              )}
            </form.Field>

            {!isEdit && (
              <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
                <Checkbox
                  checked={sendWelcomeEmail}
                  onCheckedChange={(v) => setSendWelcomeEmail(v === true)}
                />
                Send a welcome email to the supplier
              </label>
            )}
          </div>

          <DialogFooter className="border-t px-6 py-4">
            <form.Subscribe selector={(state) => state.isSubmitting}>
              {(isSubmitting) => (
                <>
                  <DialogClose asChild>
                    <Button type="button" variant="outline" disabled={isSubmitting}>
                      Cancel
                    </Button>
                  </DialogClose>
                  <AppSubmitButton isPending={isSubmitting} pendingLabel="Saving..." className="w-auto">
                    {isEdit ? "Save Changes" : "Add Supplier"}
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
