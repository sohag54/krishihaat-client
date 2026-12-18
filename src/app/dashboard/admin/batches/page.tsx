"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";
import { RoleGuard } from "@/components/auth/role-guard";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api-client";

interface AdminBatchRow {
  _id: string;
  title: string;
  farmName: string;
  cropName: string;
  harvestDate: string;
  soldKg: number;
  totalKg: number;
  status: string;
}

export default function AdminAllBatchesPage() {
  const [batches, setBatches] = React.useState<AdminBatchRow[]>([]);
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let active = true;
    const qs = statusFilter !== "all" ? `?status=${encodeURIComponent(statusFilter)}` : "";
    apiFetch<{ batches: AdminBatchRow[] }>(`/admin/batches${qs}`)
      .then((res) => {
        if (active && res?.batches) setBatches(res.batches);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [statusFilter]);

  return (
    <RoleGuard allowedRoles={["admin"]}>
      <DashboardShell role="admin">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">All Harvest Batches</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Read-only monitor of all batches across verified operators.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {["all", "open", "dispatched", "delivered", "cancelled"].map((s) => (
              <Button
                key={s}
                size="sm"
                variant={statusFilter === s ? "default" : "outline"}
                onClick={() => {
                  setLoading(true);
                  setStatusFilter(s);
                }}
                className="capitalize"
              >
                {s}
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
                  <th className="px-4 py-3">Batch</th>
                  <th className="px-4 py-3">Operator / Farm</th>
                  <th className="px-4 py-3">Crop</th>
                  <th className="px-4 py-3">Harvest Date</th>
                  <th className="px-4 py-3">Sold / Total</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {batches.map((b) => (
                  <tr key={b._id}>
                    <td className="px-4 py-3 font-semibold">{b.title}</td>
                    <td className="px-4 py-3 text-muted-foreground">{b.farmName}</td>
                    <td className="px-4 py-3 text-muted-foreground">{b.cropName}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {new Date(b.harvestDate).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 font-medium">
                      {b.soldKg} / {b.totalKg} kg
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={b.status} />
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
