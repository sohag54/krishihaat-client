"use client";

import * as React from "react";
import { Loader2, User as UserIcon } from "lucide-react";
import { toast } from "sonner";
import { RoleGuard } from "@/components/auth/role-guard";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api-client";

interface AdminUserRow {
  _id: string;
  name: string;
  email: string;
  image?: string;
  role: string;
  district?: string;
  farmName?: string;
  isVerified: boolean;
  createdAt: string;
}

export default function AdminManageUsersPage() {
  const [users, setUsers] = React.useState<AdminUserRow[]>([]);
  const [roleFilter, setRoleFilter] = React.useState("all");
  const [loading, setLoading] = React.useState(true);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const loadUsers = React.useCallback(async (role: string) => {
    try {
      const qs = role !== "all" ? `?role=${encodeURIComponent(role)}` : "";
      const res = await apiFetch<{ users: AdminUserRow[] }>(`/admin/users${qs}`);
      if (res?.users) setUsers(res.users);
    } catch {
      toast.error("Failed to load users.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    const qs = roleFilter !== "all" ? `?role=${encodeURIComponent(roleFilter)}` : "";
    apiFetch<{ users: AdminUserRow[] }>(`/admin/users${qs}`)
      .then((res) => {
        if (active && res?.users) setUsers(res.users);
      })
      .catch(() => {
        if (active) toast.error("Failed to load users.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [roleFilter]);

  async function toggleVerify(user: AdminUserRow) {
    setBusyId(user._id);
    try {
      await apiFetch(`/admin/users/${user._id}/verify`, {
        method: "PATCH",
        body: JSON.stringify({ isVerified: !user.isVerified }),
      });
      toast.success(
        `${user.name} is now ${!user.isVerified ? "Verified" : "Unverified"}.`
      );
      await loadUsers(roleFilter);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update verification.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <RoleGuard allowedRoles={["admin"]}>
      <DashboardShell role="admin">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Manage Users</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Inspect registered accounts and verify farmer group operators.
            </p>
          </div>
          <div className="flex gap-1.5">
            {["all", "user", "operator", "admin"].map((r) => (
              <Button
                key={r}
                size="sm"
                variant={roleFilter === r ? "default" : "outline"}
                onClick={() => {
                  setLoading(true);
                  setRoleFilter(r);
                }}
                className="capitalize"
              >
                {r}
              </Button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="mt-8 flex justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : (
          <div className="mt-6 overflow-x-auto rounded-2xl border border-border bg-surface shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-background text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">District</th>
                  <th className="px-4 py-3">Joined</th>
                  <th className="px-4 py-3">Verification</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {users.map((u) => (
                  <tr key={u._id}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        {u.image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={u.image}
                            alt={u.name}
                            className="h-8 w-8 rounded-full object-cover"
                          />
                        ) : (
                          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary">
                            <UserIcon className="h-4 w-4" />
                          </span>
                        )}
                        <div>
                          <p className="font-semibold">{u.name}</p>
                          {u.farmName && (
                            <p className="text-xs text-muted-foreground">{u.farmName}</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{u.email}</td>
                    <td className="px-4 py-3 capitalize font-medium">{u.role}</td>
                    <td className="px-4 py-3 text-muted-foreground">{u.district || "—"}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      {u.role === "operator" ? (
                        <div className="flex items-center gap-2">
                          <StatusBadge status={u.isVerified ? "verified" : "pending"} />
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => toggleVerify(u)}
                            disabled={busyId === u._id}
                          >
                            {u.isVerified ? "Unverify" : "Verify"}
                          </Button>
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">N/A</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </DashboardShell>
    </RoleGuard>
  );
}
