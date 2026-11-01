// Money fields are Prisma Decimals, serialised as strings ("1500.50")
export interface ISupplier {
  id: string;
  name: string;
  companyName: string;
  vatNumber: string | null;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string | null;
  postalCode: string | null;
  country: string | null;
  image: string | null;
  openingBalance: string;
  note: string | null;
  isActive: boolean;
  createdById: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ISupplierSummary {
  openingBalance: string;
  totalPurchased: string;
  totalPaid: string;
  totalReturned: string;
  due: string;
}

export interface ISupplierProfile extends ISupplier {
  createdBy: { id: string; name: string } | null;
  summary: ISupplierSummary;
}

export interface ISupplierOption {
  id: string;
  name: string;
  companyName: string;
  phone: string;
  email: string;
}

export type SupplierLedgerType = "OPENING_BALANCE" | "PURCHASE" | "PAYMENT" | "RETURN";

export interface ISupplierLedgerEntry {
  date: string;
  type: SupplierLedgerType;
  reference: string | null;
  description: string;
  debit: string; // increases what we owe
  credit: string; // decreases what we owe
  balance: string;
}

export interface ISupplierLedger {
  supplier: { id: string; name: string; companyName: string };
  from: string | null;
  to: string | null;
  broughtForward: string;
  entries: ISupplierLedgerEntry[];
  closingBalance: string;
}

export interface ISupplierPayload {
  name: string;
  companyName: string;
  vatNumber?: string | null;
  email: string;
  phone: string;
  address: string;
  city: string;
  state?: string | null;
  postalCode?: string | null;
  country?: string | null;
  openingBalance?: number;
  note?: string | null;
  sendWelcomeEmail?: boolean;
  isActive?: boolean;
  removeImage?: boolean;
}

export interface ISupplierImportResult {
  total: number;
  created: number;
  updated: number;
  failed: number;
  results: {
    row: number;
    companyName?: string;
    status: "created" | "updated" | "error";
    message?: string;
  }[];
}
