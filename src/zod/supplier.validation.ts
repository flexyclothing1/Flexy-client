import { z } from "zod";

// Mirrors the server schema (flexy-server/src/app/module/supplier/supplier.validation.ts)
export const supplierZodSchema = z.object({
  name: z.string().trim().min(1, "Contact name is required").max(100, "Name is too long"),
  companyName: z.string().trim().min(1, "Company name is required").max(150, "Name is too long"),
  vatNumber: z.string().trim().max(50, "VAT number is too long"),
  email: z.string().trim().min(1, "Email is required").email("Invalid email address"),
  phone: z.string().trim().min(1, "Phone is required").max(30, "Phone is too long"),
  address: z.string().trim().min(1, "Address is required").max(300, "Address is too long"),
  city: z.string().trim().min(1, "City is required").max(100, "City is too long"),
  state: z.string().trim().max(100, "State is too long"),
  postalCode: z.string().trim().max(20, "Postal code is too long"),
  country: z.string().trim().max(100, "Country is too long"),
  openingBalance: z
    .string()
    .trim()
    .refine((v) => v === "" || (!isNaN(Number(v)) && Number(v) >= 0), "Enter an amount of 0 or more"),
  note: z.string().trim().max(1000, "Note is too long"),
});

export type ISupplierFormData = z.infer<typeof supplierZodSchema>;
