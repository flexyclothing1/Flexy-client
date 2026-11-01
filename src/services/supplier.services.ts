/* eslint-disable @typescript-eslint/no-explicit-any */
"use server";

import { httpClient } from "@/lib/axios/httpClient";
import { ApiResponse } from "@/types/api.types";
import {
  ISupplier,
  ISupplierImportResult,
  ISupplierLedger,
  ISupplierOption,
  ISupplierProfile,
} from "@/types/supplier.types";

// Server actions hide thrown error messages in production, so failures come
// back as { success: false, message } for the UI to show.
const failure = (error: any, fallback: string): ApiResponse<null> => ({
  success: false,
  message: error?.response?.data?.message || fallback,
  data: null,
});

const multipart = { headers: { "Content-Type": "multipart/form-data" } };

export const getSuppliers = async (queryParams?: Record<string, string>) => {
  try {
    return await httpClient.get<ISupplier[]>("/suppliers", { params: queryParams });
  } catch (error) {
    console.error("Error fetching suppliers:", error);
    throw error;
  }
};

// Every matching supplier, for CSV export / print
export const exportSuppliers = async (queryParams?: Record<string, string>) => {
  try {
    return await httpClient.get<ISupplier[]>("/suppliers/export", { params: queryParams });
  } catch (error) {
    return failure(error, "Failed to export suppliers");
  }
};

// Async dropdowns (purchase forms): active suppliers only, max 20
export const searchSuppliers = async (q: string) => {
  try {
    return await httpClient.get<ISupplierOption[]>("/suppliers/search", { params: { q } });
  } catch (error) {
    return failure(error, "Failed to search suppliers");
  }
};

export const getSupplierById = async (id: string) => {
  try {
    return await httpClient.get<ISupplierProfile>(`/suppliers/${id}`);
  } catch (error) {
    console.error("Error fetching supplier:", error);
    throw error;
  }
};

export const getSupplierLedger = async (id: string, params?: { from?: string; to?: string }) => {
  try {
    return await httpClient.get<ISupplierLedger>(`/suppliers/${id}/ledger`, { params });
  } catch (error) {
    console.error("Error fetching supplier ledger:", error);
    throw error;
  }
};

// formData: "data" (JSON payload) + optional "image" file
export const createSupplier = async (formData: FormData) => {
  try {
    return await httpClient.post<ISupplier & { warning?: string }>(
      "/suppliers",
      formData,
      multipart,
    );
  } catch (error) {
    return failure(error, "Failed to create supplier");
  }
};

export const updateSupplier = async (id: string, formData: FormData) => {
  try {
    return await httpClient.patch<ISupplier>(`/suppliers/${id}`, formData, multipart);
  } catch (error) {
    return failure(error, "Failed to update supplier");
  }
};

// Deactivates (soft delete); history keeps the supplier link
export const deleteSupplier = async (id: string) => {
  try {
    return await httpClient.delete<ISupplier>(`/suppliers/${id}`);
  } catch (error) {
    return failure(error, "Failed to deactivate supplier");
  }
};

export const bulkDeleteSuppliers = async (ids: string[]) => {
  try {
    return await httpClient.post<{ deactivated: number }>("/suppliers/bulk-delete", { ids });
  } catch (error) {
    return failure(error, "Failed to deactivate suppliers");
  }
};

// formData: "file" (.csv)
export const importSuppliers = async (formData: FormData) => {
  try {
    return await httpClient.post<ISupplierImportResult>("/suppliers/import", formData, multipart);
  } catch (error) {
    return failure(error, "Failed to import suppliers");
  }
};
