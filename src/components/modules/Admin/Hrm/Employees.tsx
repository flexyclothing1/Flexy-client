"use client";

import DataTable from "@/components/shared/table/DataTable";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { confirmAction } from "@/lib/confirmAction";
import { usePermissions } from "@/providers/PermissionProvider";
import { createEmployee, deleteEmployees, getEmployees, updateEmployee } from "@/services/erp.services";
import { getStaffRoles } from "@/services/staff.services";
import { IEmployee } from "@/types/erp.types";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ColumnDef } from "@tanstack/react-table";
import { Plus, UserRound } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { DepartmentSelect } from "../Erp/ErpSelects";
import { formatTaka, toDateInput } from "../Erp/erpUtils";
import { Field, FormDialog } from "../Erp/FormDialog";
import { useErpList } from "../Erp/useErpList";

function EmployeeDialog({ employee, onClose }: { employee: IEmployee | null; onClose: () => void }) {
  const queryClient = useQueryClient();
  const { isStaff } = usePermissions();
  const [form, setForm] = useState({
    name: employee?.name ?? "",
    email: employee?.email ?? "",
    phone: employee?.phone ?? "",
    departmentId: employee?.departmentId ?? "",
    designation: employee?.designation ?? "",
    joiningDate: employee?.joiningDate ? toDateInput(employee.joiningDate) : "",
    basicSalary: employee?.basicSalary ? String(Number(employee.basicSalary)) : "",
    address: employee?.address ?? "",
    city: employee?.city ?? "",
    country: employee?.country ?? "",
  });
  const [image, setImage] = useState<File | null>(null);
  const [addAsUser, setAddAsUser] = useState(false);
  const [password, setPassword] = useState("");
  const [staffRoleId, setStaffRoleId] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const { data: rolesResponse } = useQuery({
    queryKey: ["staff-roles"],
    queryFn: getStaffRoles,
    enabled: !employee && !isStaff,
  });
  const roles = rolesResponse ?? [];

  const save = async () => {
    if (!form.name.trim() || !form.email.trim() || !form.phone.trim()) return toast.error("Name, email and phone are required");
    if (!form.departmentId) return toast.error("Choose a department");
    if (addAsUser && (password.length < 8 || !staffRoleId)) return toast.error("Login needs a role and a password of 8+ characters");

    const data = {
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      departmentId: form.departmentId,
      designation: form.designation.trim() || null,
      joiningDate: form.joiningDate || null,
      basicSalary: form.basicSalary ? Number(form.basicSalary) : null,
      address: form.address.trim() || null,
      city: form.city.trim() || null,
      country: form.country.trim() || null,
      ...(!employee && { addAsUser, ...(addAsUser && { password, staffRoleId }) }),
    };
    const formData = new FormData();
    formData.append("data", JSON.stringify(data));
    if (image) formData.append("image", image);

    setSaving(true);
    try {
      const result = employee ? await updateEmployee(employee.id, formData) : await createEmployee(formData);
      if (!result.success) return toast.error(result.message);
      toast.success(employee ? "Employee updated" : "Employee added");
      void queryClient.invalidateQueries({ queryKey: ["employees"] });
      void queryClient.invalidateQueries({ queryKey: ["departments"] });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <FormDialog open onOpenChange={(o) => !o && onClose()} title={employee ? "Edit employee" : "New employee"} saving={saving} onSubmit={save} wide>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name *">
          <Input value={form.name} onChange={set("name")} />
        </Field>
        <Field label="Department *">
          <DepartmentSelect value={form.departmentId} onChange={(id) => setForm((f) => ({ ...f, departmentId: id }))} />
        </Field>
        <Field label="Email *">
          <Input type="email" value={form.email} onChange={set("email")} />
        </Field>
        <Field label="Phone *">
          <Input value={form.phone} onChange={set("phone")} />
        </Field>
        <Field label="Designation">
          <Input value={form.designation} onChange={set("designation")} />
        </Field>
        <Field label="Joining date">
          <Input type="date" value={form.joiningDate} onChange={set("joiningDate")} />
        </Field>
        <Field label="Basic salary" hint="Prefilled when paying payroll">
          <Input type="number" min="0" step="any" value={form.basicSalary} onChange={set("basicSalary")} />
        </Field>
        <Field label="Photo">
          <Input type="file" accept="image/png,image/jpeg,image/gif,image/webp" onChange={(e) => setImage(e.target.files?.[0] ?? null)} />
        </Field>
        <Field label="Address" className="sm:col-span-2">
          <Input value={form.address} onChange={set("address")} />
        </Field>
        <Field label="City">
          <Input value={form.city} onChange={set("city")} />
        </Field>
        <Field label="Country">
          <Input value={form.country} onChange={set("country")} />
        </Field>
      </div>

      {!employee && !isStaff && (
        <div className="space-y-3 rounded-lg border p-3">
          <label className="flex items-center gap-2 text-sm font-medium">
            <input type="checkbox" checked={addAsUser} onChange={(e) => setAddAsUser(e.target.checked)} />
            Also create a dashboard login (staff account)
          </label>
          {addAsUser && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Role *">
                <Select value={staffRoleId} onValueChange={setStaffRoleId}>
                  <SelectTrigger>
                    <SelectValue placeholder={roles.length ? "Select a role" : "Create a role first"} />
                  </SelectTrigger>
                  <SelectContent>
                    {roles.map((r) => (
                      <SelectItem key={r.id} value={r.id}>
                        {r.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Password *" hint="At least 8 characters. The login email is the employee email.">
                <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
              </Field>
            </div>
          )}
        </div>
      )}
    </FormDialog>
  );
}

export default function Employees() {
  const queryClient = useQueryClient();
  const { can } = usePermissions();
  const [departmentId, setDepartmentId] = useState("");
  const [showInactive, setShowInactive] = useState(false);
  const [editing, setEditing] = useState<IEmployee | null | "new">(null);
  const { tableProps } = useErpList("employees", getEmployees, { departmentId, isActive: showInactive ? "false" : "true" }, {
    searchPlaceholder: "Search name, email, phone...",
  });
  const refresh = () => void queryClient.invalidateQueries({ queryKey: ["employees"] });
  const manage = can("employee.manage");

  const columns: ColumnDef<IEmployee>[] = [
    {
      accessorKey: "name",
      header: "Employee",
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <div className="flex size-8 items-center justify-center overflow-hidden rounded-full bg-muted">
            {row.original.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={row.original.image} alt="" className="h-full w-full object-cover" />
            ) : (
              <UserRound className="size-4 text-muted-foreground" />
            )}
          </div>
          <div>
            <p className="font-semibold">{row.original.name}</p>
            <p className="text-xs text-muted-foreground">{row.original.designation || "—"}</p>
          </div>
        </div>
      ),
    },
    { id: "department", header: "Department", cell: ({ row }) => row.original.department.name },
    {
      id: "contact",
      header: "Contact",
      cell: ({ row }) => (
        <div className="text-xs">
          <p>{row.original.email}</p>
          <p className="text-muted-foreground">{row.original.phone}</p>
        </div>
      ),
    },
    { id: "salary", header: "Basic salary", cell: ({ row }) => (row.original.basicSalary ? formatTaka(row.original.basicSalary) : "—") },
    {
      id: "login",
      header: "Login",
      cell: ({ row }) =>
        row.original.user ? (
          <Badge variant="outline">{row.original.user.staffRole?.name ?? "User"}{row.original.user.status !== "ACTIVE" ? " · blocked" : ""}</Badge>
        ) : (
          <span className="text-xs text-muted-foreground">No login</span>
        ),
    },
  ];

  const reactivate = async (e: IEmployee) => {
    const formData = new FormData();
    formData.append("data", JSON.stringify({ isActive: true }));
    const result = await updateEmployee(e.id, formData);
    if (!result.success) return toast.error(result.message);
    toast.success("Employee reactivated");
    refresh();
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="w-56">
          <DepartmentSelect value={departmentId} onChange={setDepartmentId} allowAll className="h-9" />
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)} /> Show inactive
        </label>
      </div>
      <DataTable
        columns={columns}
        {...tableProps}
        emptyMessage="No employees yet."
        actions={
          manage
            ? {
                onEdit: (e) => setEditing(e),
                extra: [{ label: "Reactivate", hidden: (e) => e.isActive, onClick: reactivate }],
                onDelete: async (e) => {
                  if (!e.isActive) return;
                  const ok = await confirmAction({
                    title: `Deactivate ${e.name}?`,
                    text: e.user ? "Their dashboard login is blocked too." : undefined,
                    confirmText: "Deactivate",
                  });
                  if (!ok) return;
                  const result = await deleteEmployees([e.id]);
                  if (!result.success) return toast.error(result.message);
                  toast.success("Employee deactivated");
                  refresh();
                },
              }
            : undefined
        }
        toolbarAction={
          manage && (
            <Button size="sm" className="gap-1.5 shadow-md" onClick={() => setEditing("new")}>
              <Plus className="size-4" /> New Employee
            </Button>
          )
        }
      />
      {editing && <EmployeeDialog employee={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
    </div>
  );
}
