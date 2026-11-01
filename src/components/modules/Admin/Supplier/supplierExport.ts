import * as XLSX from "xlsx";
import { ISupplier } from "@/types/supplier.types";

const toRows = (suppliers: ISupplier[]) =>
  suppliers.map((s) => ({
    Company: s.companyName,
    "Contact Person": s.name,
    "VAT No.": s.vatNumber ?? "",
    Email: s.email,
    Phone: s.phone,
    Address: s.address,
    City: s.city,
    State: s.state ?? "",
    "Postal Code": s.postalCode ?? "",
    Country: s.country ?? "",
    "Opening Balance": Number(s.openingBalance),
    Status: s.isActive ? "Active" : "Inactive",
  }));

export const exportSuppliersCsv = (suppliers: ISupplier[]) => {
  const worksheet = XLSX.utils.json_to_sheet(toRows(suppliers));
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Suppliers");
  XLSX.writeFile(workbook, "suppliers.csv", { bookType: "csv" });
};

const escapeHtml = (value: unknown) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

// Opens a plain printable table; "Save as PDF" in the print dialog gives a PDF
export const printSuppliers = (suppliers: ISupplier[]) => {
  const rows = toRows(suppliers);
  const columns = ["Company", "Contact Person", "VAT No.", "Email", "Phone", "Address", "City", "Status"] as const;

  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Suppliers</title>
<style>
  body { font-family: Arial, sans-serif; font-size: 12px; margin: 24px; color: #111; }
  h1 { font-size: 18px; margin: 0 0 4px; }
  p { margin: 0 0 16px; color: #555; }
  table { width: 100%; border-collapse: collapse; }
  th, td { border: 1px solid #ccc; padding: 6px 8px; text-align: left; vertical-align: top; }
  th { background: #f3f3f3; }
</style></head><body>
<h1>Suppliers</h1>
<p>${rows.length} supplier(s) · printed ${new Date().toLocaleString()}</p>
<table><thead><tr>${columns.map((c) => `<th>${c}</th>`).join("")}</tr></thead>
<tbody>${rows
    .map((row) => `<tr>${columns.map((c) => `<td>${escapeHtml(row[c])}</td>`).join("")}</tr>`)
    .join("")}</tbody></table></body></html>`;

  const win = window.open("", "_blank");
  if (!win) return false;
  win.document.write(html);
  win.document.close();
  win.focus();
  win.print();
  return true;
};
