import { useState, useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { Check, Plus, RefreshCw, Shield, UserCheck, UserPlus, UserX } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/nagraksha/AppShell";
import { Panel } from "@/components/nagraksha/primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { nagrakshaApi, type ApiUser } from "@/lib/nagraksha/api-client";
import type { UserRole } from "@/lib/nagraksha/types";

export const Route = createFileRoute("/admin/users")({
  head: () => ({
    meta: [
      { title: "Users & Roles — NAGRAKSHA Administrator" },
      {
        name: "description",
        content:
          "Manage NAGRAKSHA users and role assignments across citizen, police, control room and administrator access levels.",
      },
      { property: "og:title", content: "Users & Roles — NAGRAKSHA Administrator" },
      {
        property: "og:description",
        content: "Role-based access management for the NAGRAKSHA platform.",
      },
    ],
  }),
  component: AdminUsers,
});

const ROLE_MATRIX = [
  ["Citizen", "Heatmap, safe route, SOS, reporting, own profile only"],
  ["Police", "Incidents, cameras, dispatch, analytics, citizen reports queue"],
  ["Control Room", "City command dashboard, live alerts, camera monitor, patrol tracking"],
  ["Admin", "Full system governance, user provisioning, models, health telemetry, audit logs"],
];

function AdminUsers() {
  const [users, setUsers] = useState<ApiUser[]>([]);
  const [openModal, setOpenModal] = useState(false);
  const [provisionRole, setProvisionRole] = useState<UserRole>("police");
  const [loading, setLoading] = useState(false);

  const { register, handleSubmit, reset } = useForm<{
    name: string;
    email: string;
    area: string;
    pass: string;
  }>({
    defaultValues: { name: "", email: "", area: "Sitabuldi Police Station", pass: "" },
  });

  const loadUsers = async () => {
    try {
      const res = await nagrakshaApi.getAdminUsers();
      setUsers(res.users);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load user accounts";
      toast.error("Failed to load user accounts", { description: msg });
    }
  };

  useEffect(() => {
    loadUsers();
    window.addEventListener("nagraksha-sync", loadUsers);
    return () => window.removeEventListener("nagraksha-sync", loadUsers);
  }, []);

  const handleCreateUser = async (data: {
    name: string;
    email: string;
    area: string;
    pass: string;
  }) => {
    if (!data.name || !data.email || !data.pass) {
      toast.error("Please fill all required fields.");
      return;
    }
    setLoading(true);
    try {
      await nagrakshaApi.createAdminUser({
        name: data.name.trim(),
        email: data.email.trim(),
        role: provisionRole,
        area: data.area.trim(),
        pass: data.pass,
      });
      toast.success(`Provisioned ${provisionRole.toUpperCase()} account for ${data.name}`);
      setOpenModal(false);
      reset();
      loadUsers();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Provisioning failed";
      toast.error("Provisioning failed", { description: msg });
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStatus = async (user: ApiUser) => {
    const nextStatus = user.status === "active" ? "suspended" : "active";
    try {
      await nagrakshaApi.updateAdminUserStatus(user.id, nextStatus);
      toast.success(`User status updated`, {
        description: `${user.name} is now ${nextStatus.toUpperCase()}.`,
      });
      loadUsers();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Update failed";
      toast.error("Update failed", { description: msg });
    }
  };

  return (
    <AppShell
      role="admin"
      title="User Accounts & Role Management"
      subtitle="Strict RBAC Enforcement · Public registration restricted to Citizen role only"
      headerAction={
        <div className="flex items-center gap-2">
          <Dialog open={openModal} onOpenChange={setOpenModal}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-1.5">
                <UserPlus className="size-3.5" /> Provision Staff Account
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Provision Authorized Staff Account</DialogTitle>
                <DialogDescription>
                  Create privileged accounts for Police Officers, Control Room Operators, or
                  Administrators.
                </DialogDescription>
              </DialogHeader>

              <form className="space-y-3.5 pt-2" onSubmit={handleSubmit(handleCreateUser)}>
                <div className="space-y-1">
                  <Label>Assigned Role</Label>
                  <Select
                    value={provisionRole}
                    onValueChange={(r: string) => setProvisionRole(r as UserRole)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="police">Police Officer</SelectItem>
                      <SelectItem value="control-room">Control Room Operator</SelectItem>
                      <SelectItem value="admin">Platform Administrator</SelectItem>
                      <SelectItem value="citizen">Citizen (Standard)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <Label>Full Name / Title</Label>
                  <Input
                    placeholder="e.g. Inspector Vinay Deshmukh"
                    {...register("name", { required: true })}
                  />
                </div>

                <div className="space-y-1">
                  <Label>Official Email Address</Label>
                  <Input
                    type="email"
                    placeholder="vinay@nagpurpolice.gov.in"
                    {...register("email", { required: true })}
                  />
                </div>

                <div className="space-y-1">
                  <Label>Posting Division / Station</Label>
                  <Input
                    placeholder="e.g. Sitabuldi Police Station"
                    {...register("area", { required: true })}
                  />
                </div>

                <div className="space-y-1">
                  <Label>Temporary Password</Label>
                  <Input
                    type="password"
                    placeholder="Minimum 8 characters"
                    {...register("pass", { required: true })}
                  />
                </div>

                <Button type="submit" className="w-full mt-2" disabled={loading}>
                  {loading ? "Provisioning..." : "Provision Account"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>

          <Button
            size="icon"
            variant="outline"
            className="size-9"
            onClick={loadUsers}
            title="Refresh Users"
          >
            <RefreshCw className="size-4" />
          </Button>
        </div>
      }
    >
      <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <Panel title={`${users.length} Authorized Accounts`} contentClassName="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-4 py-2 text-left font-medium">User ID</th>
                  <th className="px-4 py-2 text-left font-medium">Name</th>
                  <th className="px-4 py-2 text-left font-medium">Role</th>
                  <th className="px-4 py-2 text-left font-medium">Posting / Area</th>
                  <th className="px-4 py-2 text-left font-medium">Status</th>
                  <th className="px-4 py-2 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {users.map((u) => {
                  const status = u.status || "active";
                  return (
                    <tr key={u.id} className="hover:bg-secondary/60">
                      <td className="px-4 py-2 font-mono text-xs text-muted-foreground">{u.id}</td>
                      <td className="px-4 py-2 font-medium">{u.name}</td>
                      <td className="px-4 py-2">
                        <Badge variant="outline" className="capitalize text-xs font-mono">
                          {u.role}
                        </Badge>
                      </td>
                      <td className="px-4 py-2 text-muted-foreground text-xs">{u.area}</td>
                      <td className="px-4 py-2">
                        <Badge
                          variant={status === "active" ? "secondary" : "destructive"}
                          className="text-[10px]"
                        >
                          {status}
                        </Badge>
                      </td>
                      <td className="px-4 py-2 text-right">
                        {u.role !== "admin" && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-6 text-[11px] text-muted-foreground hover:text-foreground"
                            onClick={() => handleToggleStatus(u)}
                          >
                            {status === "active" ? "Suspend" : "Activate"}
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel title="Role Permission & Security Matrix" contentClassName="p-0">
          <ul className="divide-y divide-border">
            {ROLE_MATRIX.map(([r, p]) => (
              <li key={r} className="px-4 py-3">
                <p className="text-sm font-semibold">{r}</p>
                <p className="mt-0.5 text-xs text-muted-foreground leading-relaxed">{p}</p>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </AppShell>
  );
}
