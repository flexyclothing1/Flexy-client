"use client";

import { useQueryClient } from "@tanstack/react-query";
import CsvImportDialog from "@/components/shared/CsvImportDialog";
import { importSuppliers } from "@/services/supplier.services";

export default function ImportSuppliersDialog() {
  const queryClient = useQueryClient();

  return (
    <CsvImportDialog
      title="Import Suppliers"
      description="Rows are matched by company name: existing suppliers are updated and re-activated, new ones are created. Rows with errors are skipped."
      sampleHeader="name,image,company_name,vat_number,email,phone_number,address,city,state,postal_code,country"
      sampleRow='Rahim Uddin,,Apex Footwear Supply,BIN-0001,rahim@example.com,01711000001,"12 Tejgaon I/A",Dhaka,Dhaka,1208,Bangladesh'
      sampleFilename="supplier-import-sample.csv"
      requiredNote="Required: name, company_name, email, phone_number, address, city. image is an optional image URL."
      onImport={importSuppliers}
      onImported={() => void queryClient.invalidateQueries({ queryKey: ["suppliers"] })}
    />
  );
}
