/* eslint-disable @typescript-eslint/no-explicit-any */
"use server";

import { httpClient } from "@/lib/axios/httpClient";
import { ApiResponse } from "@/types/api.types";
import {
  IAdjustment,
  IAdjustmentPayload,
  ICsvImportResult,
  IProductWarehouseStock,
  IStockCount,
  IStockCountDifferences,
  IStockItem,
  IStockMovementReport,
  IStockSummary,
  ITransfer,
  ITransferPayload,
  IWarehouse,
  IWarehouseDetail,
  IWarehouseOption,
  IWarehouseStockRow,
  TransferStatus,
} from "@/types/inventory.types";

// Server actions hide thrown error messages in production. Mutations and
// lookups return { success: false, message } instead; list queries throw so
// react-query shows its error state.
const failure = (error: any, fallback: string): ApiResponse<null> => ({
  success: false,
  message: error?.response?.data?.message || fallback,
  data: null,
});

const attempt = async <T>(fn: () => Promise<ApiResponse<T>>, fallback: string) => {
  try {
    return await fn();
  } catch (error) {
    return failure(error, fallback);
  }
};

const multipart = { headers: { "Content-Type": "multipart/form-data" } };

// ── Warehouses ───────────────────────────────────────────────────────

export const getWarehouses = async (params?: Record<string, string>) =>
  httpClient.get<IWarehouse[]>("/warehouses", { params });

export const getWarehouseOptions = async () =>
  attempt(() => httpClient.get<IWarehouseOption[]>("/warehouses/options"), "Failed to load warehouses");

export const getWarehouseById = async (id: string) => httpClient.get<IWarehouseDetail>(`/warehouses/${id}`);

export const getWarehouseStock = async (id: string, params?: Record<string, string>) =>
  httpClient.get<IWarehouseStockRow[]>(`/warehouses/${id}/stock`, { params });

export const getStockSummary = async (warehouseId?: string) =>
  httpClient.get<IStockSummary>("/warehouses/summary", { params: warehouseId ? { warehouseId } : undefined });

export const getProductWarehouseStock = async (productId: string) =>
  attempt(
    () => httpClient.get<IProductWarehouseStock>(`/warehouses/product-stock/${productId}`),
    "Failed to load stock by warehouse",
  );

export const searchWarehouseItems = async (warehouseId: string, q: string, inStockOnly: boolean) =>
  attempt(
    () =>
      httpClient.get<IStockItem[]>(`/warehouses/${warehouseId}/items`, {
        params: { q, inStockOnly: String(inStockOnly) },
      }),
    "Failed to search products",
  );

export const getStockMovements = async (params: Record<string, string>) =>
  attempt(() => httpClient.get<IStockMovementReport>("/warehouses/movements", { params }), "Failed to load movements");

export const createWarehouse = async (payload: Record<string, unknown>) =>
  attempt(() => httpClient.post<IWarehouse>("/warehouses", payload), "Failed to create warehouse");

export const updateWarehouse = async (id: string, payload: Record<string, unknown>) =>
  attempt(() => httpClient.patch<IWarehouse>(`/warehouses/${id}`, payload), "Failed to update warehouse");

export const deleteWarehouse = async (id: string) =>
  attempt(() => httpClient.delete<IWarehouse>(`/warehouses/${id}`), "Failed to deactivate warehouse");

export const bulkDeleteWarehouses = async (ids: string[]) =>
  attempt(
    () =>
      httpClient.post<{ deactivated: number; skipped: { id: string; name: string; reason: string }[] }>(
        "/warehouses/bulk-delete",
        { ids },
      ),
    "Failed to deactivate warehouses",
  );

export const importWarehouses = async (formData: FormData) =>
  attempt(() => httpClient.post<ICsvImportResult>("/warehouses/import", formData, multipart), "Failed to import");

// ── Transfers ────────────────────────────────────────────────────────

export const getTransfers = async (params?: Record<string, string>) =>
  httpClient.get<ITransfer[]>("/transfers", { params });

export const getTransferById = async (id: string) =>
  attempt(() => httpClient.get<ITransfer>(`/transfers/${id}`), "Failed to load transfer");

export const createTransfer = async (payload: ITransferPayload) =>
  attempt(() => httpClient.post<ITransfer>("/transfers", payload), "Failed to save transfer");

export const updateTransfer = async (id: string, payload: ITransferPayload) =>
  attempt(() => httpClient.patch<ITransfer>(`/transfers/${id}`, payload), "Failed to update transfer");

export const updateTransferStatus = async (id: string, status: TransferStatus) =>
  attempt(() => httpClient.patch<ITransfer>(`/transfers/${id}/status`, { status }), "Failed to change status");

export const deleteTransfer = async (id: string) =>
  attempt(() => httpClient.delete<ITransfer>(`/transfers/${id}`), "Failed to delete transfer");

// ── Adjustments ──────────────────────────────────────────────────────

export const getAdjustments = async (params?: Record<string, string>) =>
  httpClient.get<IAdjustment[]>("/adjustments", { params });

export const getAdjustmentById = async (id: string) =>
  attempt(() => httpClient.get<IAdjustment>(`/adjustments/${id}`), "Failed to load adjustment");

export const createAdjustment = async (payload: IAdjustmentPayload) =>
  attempt(() => httpClient.post<IAdjustment>("/adjustments", payload), "Failed to save adjustment");

export const updateAdjustment = async (id: string, payload: IAdjustmentPayload) =>
  attempt(() => httpClient.patch<IAdjustment>(`/adjustments/${id}`, payload), "Failed to update adjustment");

export const deleteAdjustment = async (id: string) =>
  attempt(() => httpClient.delete<IAdjustment>(`/adjustments/${id}`), "Failed to delete adjustment");

// ── Stock counts ─────────────────────────────────────────────────────

export const getStockCounts = async (params?: Record<string, string>) =>
  httpClient.get<IStockCount[]>("/stock-counts", { params });

export const createStockCount = async (payload: {
  warehouseId: string;
  type: "FULL" | "PARTIAL";
  categoryIds?: string[];
  brandIds?: string[];
  note?: string | null;
}) => attempt(() => httpClient.post<IStockCount>("/stock-counts", payload), "Failed to create stock count");

export const getStockCountSheet = async (id: string) =>
  attempt(() => httpClient.get<{ filename: string; csv: string }>(`/stock-counts/${id}/sheet`), "Failed to get sheet");

export const finalizeStockCount = async (id: string, formData: FormData) =>
  attempt(
    () => httpClient.post<IStockCountDifferences>(`/stock-counts/${id}/finalize`, formData, multipart),
    "Failed to upload the counted sheet",
  );

export const getStockCountDifferences = async (id: string) =>
  attempt(
    () => httpClient.get<IStockCountDifferences>(`/stock-counts/${id}/differences`),
    "Failed to load differences",
  );

export const deleteStockCount = async (id: string) =>
  attempt(() => httpClient.delete<{ id: string }>(`/stock-counts/${id}`), "Failed to delete stock count");
