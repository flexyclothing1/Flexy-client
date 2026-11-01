"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Download, FileUp, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ApiResponse } from "@/types/api.types";

export interface CsvImportResult {
  total: number;
  created: number;
  updated: number;
  failed: number;
  results: {
    row: number;
    name?: string;
    companyName?: string;
    status: "created" | "updated" | "error";
    message?: string;
  }[];
}

interface CsvImportDialogProps {
  title: string;
  description: string;
  sampleHeader: string;
  sampleRow: string;
  sampleFilename: string;
  requiredNote: string;
  onImport: (formData: FormData) => Promise<ApiResponse<CsvImportResult | null>>;
  onImported: () => void;
}

const statusStyle = {
  created: "border-green-200 bg-green-500/10 text-green-600",
  updated: "border-blue-200 bg-blue-500/10 text-blue-600",
  error: "border-red-200 bg-red-500/10 text-red-600",
};

export const downloadTextFile = (filename: string, text: string, type = "text/csv") => {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
};

// Upload a CSV, then show a per-row created / updated / error summary
export default function CsvImportDialog({
  title,
  description,
  sampleHeader,
  sampleRow,
  sampleFilename,
  requiredNote,
  onImport,
  onImported,
}: CsvImportDialogProps) {
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<CsvImportResult | null>(null);

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) {
      setFile(null);
      setResult(null);
    }
  };

  const handleImport = async () => {
    if (!file) {
      toast.error("Choose a CSV file first");
      return;
    }
    setBusy(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const response = await onImport(formData);
      if (!response.success || !response.data) {
        toast.error(response.message || "Import failed");
        return;
      }
      setResult(response.data);
      toast.success(response.message);
      onImported();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button type="button" variant="secondary" size="sm" className="gap-2">
          <FileUp className="size-4" />
          Import CSV
        </Button>
      </DialogTrigger>

      <DialogContent className="max-h-[90vh] w-[calc(100vw-1.5rem)] max-w-xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-lg border bg-muted/30 p-3 text-xs">
            <p className="mb-1 font-semibold">Columns</p>
            <code className="break-all">{sampleHeader}</code>
            <p className="mt-2 text-muted-foreground">{requiredNote}</p>
            <Button
              type="button"
              variant="link"
              size="sm"
              className="mt-1 h-auto gap-1 p-0"
              onClick={() => downloadTextFile(sampleFilename, `${sampleHeader}\n${sampleRow}\n`)}
            >
              <Download className="size-3.5" /> Download sample CSV
            </Button>
          </div>

          <input
            type="file"
            accept=".csv,text/csv"
            onChange={(e) => {
              setFile(e.target.files?.[0] ?? null);
              setResult(null);
            }}
            className="block w-full text-sm file:mr-3 file:rounded-md file:border-0 file:bg-primary file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-primary-foreground"
          />

          <Button className="w-full" onClick={handleImport} disabled={busy || !file}>
            {busy ? (
              <>
                <Loader2 className="mr-2 size-4 animate-spin" /> Importing...
              </>
            ) : (
              "Import"
            )}
          </Button>

          {result && (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-2 text-center text-sm">
                <div className="rounded-lg border p-2">
                  <p className="text-lg font-bold text-green-600">{result.created}</p>
                  <p className="text-xs text-muted-foreground">Created</p>
                </div>
                <div className="rounded-lg border p-2">
                  <p className="text-lg font-bold text-blue-600">{result.updated}</p>
                  <p className="text-xs text-muted-foreground">Updated</p>
                </div>
                <div className="rounded-lg border p-2">
                  <p className="text-lg font-bold text-red-600">{result.failed}</p>
                  <p className="text-xs text-muted-foreground">Failed</p>
                </div>
              </div>

              <div className="max-h-60 overflow-y-auto rounded-lg border">
                <table className="w-full text-xs">
                  <thead className="sticky top-0 bg-muted">
                    <tr>
                      <th className="px-2 py-1.5 text-left">Row</th>
                      <th className="px-2 py-1.5 text-left">Name</th>
                      <th className="px-2 py-1.5 text-left">Result</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.results.map((r) => (
                      <tr key={r.row} className="border-t">
                        <td className="px-2 py-1.5">{r.row}</td>
                        <td className="px-2 py-1.5">{r.companyName || r.name || "—"}</td>
                        <td className="px-2 py-1.5">
                          <Badge variant="outline" className={statusStyle[r.status]}>
                            {r.status}
                          </Badge>
                          {r.message && <p className="mt-1 text-red-600">{r.message}</p>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
