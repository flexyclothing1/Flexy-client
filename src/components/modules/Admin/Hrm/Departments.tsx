"use client";

import DataTable from "@/components/shared/table/DataTable";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { confirmAction } from "@/lib/confirmAction";
import { deleteDepartments, getDepartments, saveDepartment } from "@/services/erp.services";
import { IDepartment } from "@/types/erp.types";
import { useQueryClient } from "@tanstack/react-query";
import { ColumnDef } from "@tanstack/react-table";
import { Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Field, FormDialog } from "../Erp/FormDialog";
import { useErpList } from "../Erp/useErpList";

function DepartmentDialog({ department, onClose }: { department: IDepartment | null; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [name, setName] = useState(department?.name ?? "");
  const [saving, setSaving] = useState(false);
  const save = async () => {
    if (!name.trim()) return toast.error("Enter a name");
    setSaving(true);
    try {
      const result = await saveDepartment({ name: name.trim() }, department?.id);
      if (!result.success) return toast.error(result.message);
      toast.success("Department saved");
      void queryClient.invalidateQueries({ queryKey: ["departments"] });
      onClose();
    } finally {
      setSaving(false);
    }
  };
  return (
    <FormDialog open onOpenChange={(o) => !o && onClose()} title={department ? "Edit department" : "New department"} saving={saving} onSubmit={save}>
      <Field label="Name *">
        <Input value={name} onChange={(e) => setName(e.target.value)} autoFocus />
      </Field>
    </FormDialog>
  );
}

export default function Departments() {
  const queryClient = useQueryClient();
  const [showInactive, setShowInactive] = useState(false);
  const [editing, setEditing] = useState<IDepartment | null | "new">(null);
  const { tableProps } = useErpList("departments", getDepartments, { isActive: showInactive ? "false" : "true" });

  const refresh = () => void queryClient.invalidateQueries({ queryKey: ["departments"] });
  const columns: ColumnDef<IDepartment>[] = [
    { accessorKey: "name", header: "Department", cell: ({ row }) => <span className="font-semibold">{row.original.name}</span> },
    { id: "employees", header: "Active employees", cell: ({ row }) => row.original._count?.employees ?? 0 },
    {
      accessorKey: "isActive",
      header: "Status",
      cell: ({ row }) => <Badge variant={row.original.isActive ? "default" : "secondary"}>{row.original.isActive ? "Active" : "Inactive"}</Badge>,
    },
  ];

  return (
    <div className="space-y-3">
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)} /> Show inactive
      </label>
      <DataTable
        columns={columns}
        {...tableProps}
        emptyMessage="No departments yet."
        actions={{
          onEdit: (d) => setEditing(d),
          extra: [
            {
              label: "Reactivate",
              hidden: (d) => d.isActive,
              onClick: async (d) => {
                const result = await saveDepartment({ name: d.name, isActive: true }, d.id);
                if (!result.success) return toast.error(result.message);
                toast.success("Department reactivated");
                refresh();
              },
            },
          ],
          onDelete: async (d) => {
            if (!d.isActive) return;
            if (!(await confirmAction({ title: `Deactivate "${d.name}"?`, confirmText: "Deactivate" }))) return;
            const result = await deleteDepartments([d.id]);
            if (!result.success) return toast.error(result.message);
            toast.success("Department deactivated");
            refresh();
          },
        }}
        toolbarAction={
          <Button size="sm" className="gap-1.5 shadow-md" onClick={() => setEditing("new")}>
            <Plus className="size-4" /> New Department
          </Button>
        }
      />
      {editing && <DepartmentDialog department={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
    </div>
  );
}
