/* eslint-disable @typescript-eslint/no-explicit-any */
"use server";

import { httpClient } from "@/lib/axios/httpClient";
import { ApiResponse } from "@/types/api.types";
import {
  IAccountOption,
  IAccountPayload,
  IAccountStatement,
  IAttendance,
  IBalanceSheet,
  IDepartment,
  IEmployee,
  IEmployeeOption,
  IErpDashboard,
  IErpProfitLoss,
  IErpSetting,
  IHoliday,
  IMoneyAccount,
  IMoneyTransfer,
  IMoneyTransferPayload,
  IMyHolidays,
  IPayment,
  IPaymentPayload,
  IPayroll,
  IPayrollPayload,
  IPeriodReport,
  IPurchase,
  IPurchasePayload,
  IPurchaseProductItem,
  IPurchaseReturn,
  IPurchaseReturnPayload,
} from "@/types/erp.types";

// Server actions hide thrown error messages in production. Mutations and
// lookups return { success: false, message } instead; list queries throw so
// react-query shows its error state.
const attempt = async <T>(fn: () => Promise<ApiResponse<T>>, fallback: string): Promise<ApiResponse<T | null>> => {
  try {
    return await fn();
  } catch (error: any) {
    return { success: false, message: error?.response?.data?.message || fallback, data: null };
  }
};

const multipart = { headers: { "Content-Type": "multipart/form-data" } };
type Params = Record<string, string>;

// ── Accounts ─────────────────────────────────────────────────────────

export const getAccounts = async (params?: Params) => httpClient.get<IMoneyAccount[]>("/accounts", { params });

export const getAccountOptions = async () =>
  attempt(() => httpClient.get<IAccountOption[]>("/accounts/options"), "Failed to load accounts");

export const createAccount = async (payload: IAccountPayload) =>
  attempt(() => httpClient.post<IMoneyAccount>("/accounts", payload), "Failed to create account");

export const updateAccount = async (id: string, payload: Partial<IAccountPayload>) =>
  attempt(() => httpClient.patch<IMoneyAccount>(`/accounts/${id}`, payload), "Failed to update account");

export const makeDefaultAccount = async (id: string) =>
  attempt(() => httpClient.patch<IMoneyAccount>(`/accounts/${id}/default`, {}), "Failed to change the default account");

export const deleteAccount = async (id: string) =>
  attempt(() => httpClient.delete<IMoneyAccount>(`/accounts/${id}`), "Failed to deactivate account");

export const getBalanceSheet = async () => httpClient.get<IBalanceSheet>("/accounts/balance-sheet");

export const getAccountStatement = async (params: Params) =>
  attempt(() => httpClient.get<IAccountStatement>("/accounts/statement", { params }), "Failed to load the statement");

export const getErpSettings = async () =>
  attempt(() => httpClient.get<IErpSetting>("/accounts/settings"), "Failed to load settings");

export const updateErpSettings = async (payload: Partial<Omit<IErpSetting, "paymentAccounts">> & {
  paymentAccounts?: Record<string, string | null>;
}) => attempt(() => httpClient.patch<IErpSetting>("/accounts/settings", payload), "Failed to save settings");

// ── Money transfers ──────────────────────────────────────────────────

export const getMoneyTransfers = async (params?: Params) =>
  httpClient.get<IMoneyTransfer[]>("/money-transfers", { params });

export const createMoneyTransfer = async (payload: IMoneyTransferPayload) =>
  attempt(() => httpClient.post<IMoneyTransfer>("/money-transfers", payload), "Failed to save transfer");

export const updateMoneyTransfer = async (id: string, payload: IMoneyTransferPayload) =>
  attempt(() => httpClient.patch<IMoneyTransfer>(`/money-transfers/${id}`, payload), "Failed to update transfer");

export const deleteMoneyTransfer = async (id: string) =>
  attempt(() => httpClient.delete<IMoneyTransfer>(`/money-transfers/${id}`), "Failed to delete transfer");

// ── Expense categories (extra actions) ───────────────────────────────

export const bulkDeleteExpenseCategories = async (ids: string[]) =>
  attempt(() => httpClient.post<{ deactivated: number }>("/expenses/categories/bulk-delete", { ids }), "Failed to deactivate");

export const importExpenseCategories = async (formData: FormData) =>
  attempt(
    () =>
      httpClient.post<{ total: number; created: number; updated: number; failed: number; results: any[] }>(
        "/expenses/categories/import",
        formData,
        multipart,
      ),
    "Import failed",
  );

// ── Purchases ────────────────────────────────────────────────────────

export const getPurchases = async (params?: Params) => httpClient.get<IPurchase[]>("/purchases", { params });

export const getPurchaseById = async (id: string) =>
  attempt(() => httpClient.get<IPurchase>(`/purchases/${id}`), "Purchase not found");

export const searchPurchaseProducts = async (q: string, warehouseId?: string) =>
  attempt(
    () => httpClient.get<IPurchaseProductItem[]>("/purchases/products", { params: { q, ...(warehouseId && { warehouseId }) } }),
    "Failed to search products",
  );

export const createPurchase = async (payload: IPurchasePayload) =>
  attempt(() => httpClient.post<IPurchase>("/purchases", payload), "Failed to save purchase");

export const updatePurchase = async (id: string, payload: IPurchasePayload) =>
  attempt(() => httpClient.patch<IPurchase>(`/purchases/${id}`, payload), "Failed to update purchase");

export const deletePurchase = async (id: string) =>
  attempt(() => httpClient.delete<{ id: string }>(`/purchases/${id}`), "Failed to delete purchase");

export const getPurchasePayments = async (purchaseId: string) =>
  attempt(() => httpClient.get<IPayment[]>(`/purchases/${purchaseId}/payments`), "Failed to load payments");

export const addPurchasePayment = async (purchaseId: string, payload: IPaymentPayload) =>
  attempt(() => httpClient.post<IPayment>(`/purchases/${purchaseId}/payments`, payload), "Failed to add payment");

export const updatePurchasePayment = async (paymentId: string, payload: IPaymentPayload) =>
  attempt(() => httpClient.patch<IPayment>(`/purchases/payments/${paymentId}`, payload), "Failed to update payment");

export const deletePurchasePayment = async (paymentId: string) =>
  attempt(() => httpClient.delete<{ id: string }>(`/purchases/payments/${paymentId}`), "Failed to delete payment");

// ── Purchase returns ─────────────────────────────────────────────────

export const getPurchaseReturns = async (params?: Params) =>
  httpClient.get<IPurchaseReturn[]>("/purchase-returns", { params });

export const getPurchaseReturnById = async (id: string) =>
  attempt(() => httpClient.get<IPurchaseReturn>(`/purchase-returns/${id}`), "Purchase return not found");

export const createPurchaseReturn = async (payload: IPurchaseReturnPayload) =>
  attempt(
    () => httpClient.post<{ purchaseReturn: IPurchaseReturn; warning?: string }>("/purchase-returns", payload),
    "Failed to save return",
  );

export const updatePurchaseReturn = async (id: string, payload: IPurchaseReturnPayload) =>
  attempt(() => httpClient.patch<IPurchaseReturn>(`/purchase-returns/${id}`, payload), "Failed to update return");

export const deletePurchaseReturn = async (id: string) =>
  attempt(() => httpClient.delete<{ id: string }>(`/purchase-returns/${id}`), "Failed to delete return");

export const getSupplierPayments = async (supplierId: string, params?: Params) =>
  httpClient.get<IPayment[]>(`/suppliers/${supplierId}/payments`, { params });

// ── HRM ──────────────────────────────────────────────────────────────

export const getHrmSettings = async () => attempt(() => httpClient.get<IErpSetting>("/hrm/settings"), "Failed to load");

export const updateHrmSettings = async (payload: { hrmCheckIn: string; hrmCheckOut: string }) =>
  attempt(() => httpClient.patch<IErpSetting>("/hrm/settings", payload), "Failed to save settings");

export const getDepartments = async (params?: Params) => httpClient.get<IDepartment[]>("/hrm/departments", { params });

export const getDepartmentOptions = async () =>
  attempt(() => httpClient.get<{ id: string; name: string }[]>("/hrm/departments/options"), "Failed to load departments");

export const saveDepartment = async (payload: { name: string; isActive?: boolean }, id?: string) =>
  attempt(
    () =>
      id
        ? httpClient.patch<IDepartment>(`/hrm/departments/${id}`, payload)
        : httpClient.post<IDepartment>("/hrm/departments", payload),
    "Failed to save department",
  );

export const deleteDepartments = async (ids: string[]) =>
  attempt(() => httpClient.post<{ deactivated: number }>("/hrm/departments/bulk-delete", { ids }), "Failed to deactivate");

export const getEmployees = async (params?: Params) => httpClient.get<IEmployee[]>("/hrm/employees", { params });

export const getEmployeeOptions = async (departmentId?: string) =>
  attempt(
    () => httpClient.get<IEmployeeOption[]>("/hrm/employees/options", { params: departmentId ? { departmentId } : undefined }),
    "Failed to load employees",
  );

export const createEmployee = async (formData: FormData) =>
  attempt(() => httpClient.post<IEmployee>("/hrm/employees", formData, multipart), "Failed to create employee");

export const updateEmployee = async (id: string, formData: FormData) =>
  attempt(() => httpClient.patch<IEmployee>(`/hrm/employees/${id}`, formData, multipart), "Failed to update employee");

export const deleteEmployees = async (ids: string[]) =>
  attempt(() => httpClient.post<{ deactivated: number }>("/hrm/employees/bulk-delete", { ids }), "Failed to deactivate");

export const getAttendances = async (params?: Params) => httpClient.get<IAttendance[]>("/hrm/attendances", { params });

export const createAttendance = async (payload: {
  date: string;
  employeeIds: string[];
  checkIn: string;
  checkOut: string | null;
  note: string | null;
}) => attempt(() => httpClient.post<{ created: number; skipped: number }>("/hrm/attendances", payload), "Failed to save");

export const updateAttendance = async (
  id: string,
  payload: { checkIn: string; checkOut: string | null; note: string | null },
) => attempt(() => httpClient.patch<IAttendance>(`/hrm/attendances/${id}`, payload), "Failed to update attendance");

export const deleteAttendances = async (ids: string[]) =>
  attempt(() => httpClient.post<{ deleted: number }>("/hrm/attendances/bulk-delete", { ids }), "Failed to delete");

export const getHolidays = async (params?: Params) => httpClient.get<IHoliday[]>("/hrm/holidays", { params });

export const getMyHolidays = async (month: string) =>
  attempt(() => httpClient.get<IMyHolidays>("/hrm/holidays/my", { params: { month } }), "Failed to load holidays");

export const saveHoliday = async (payload: { fromDate: string; toDate: string; note: string | null }, id?: string) =>
  attempt(
    () =>
      id ? httpClient.patch<IHoliday>(`/hrm/holidays/${id}`, payload) : httpClient.post<IHoliday>("/hrm/holidays", payload),
    "Failed to save leave request",
  );

export const approveHoliday = async (id: string) =>
  attempt(() => httpClient.patch<IHoliday>(`/hrm/holidays/${id}/approve`, {}), "Failed to approve");

export const deleteHoliday = async (id: string) =>
  attempt(() => httpClient.delete<{ id: string }>(`/hrm/holidays/${id}`), "Failed to delete");

export const getPayrolls = async (params?: Params) => httpClient.get<IPayroll[]>("/hrm/payrolls", { params });

export const savePayroll = async (payload: IPayrollPayload, id?: string) =>
  attempt(
    () =>
      id ? httpClient.patch<IPayroll>(`/hrm/payrolls/${id}`, payload) : httpClient.post<IPayroll>("/hrm/payrolls", payload),
    "Failed to save payroll",
  );

export const deletePayroll = async (id: string) =>
  attempt(() => httpClient.delete<{ id: string }>(`/hrm/payrolls/${id}`), "Failed to delete payroll");

// ── Reports ──────────────────────────────────────────────────────────

const report = async <T>(path: string, params?: Params) =>
  attempt(() => httpClient.get<T>(`/erp-reports/${path}`, { params }), "Failed to load the report");

export const getErpDashboard = async (params?: Params) => report<IErpDashboard>("dashboard", params);
export const getErpProfitLoss = async (params: Params) => report<IErpProfitLoss>("profit-loss", params);
export const getPeriodReport = async (
  kind: "purchase" | "sale",
  grain: "daily" | "monthly",
  params: Params,
) => report<IPeriodReport>(`${kind}/${grain}`, params);
export const getErpReport = async (path: string, params?: Params) => report<any>(path, params);
