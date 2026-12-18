"use client";

import * as React from "react";
import { Loader2, Wallet } from "lucide-react";
import { RoleGuard } from "@/components/auth/role-guard";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api-client";

interface AdminPaymentRow {
  _id: string;
  tranId: string;
  buyerEmail: string;
  operatorEmail: string;
  cropName: string;
  amount: number;
  cardType?: string;
  status: string;
  createdAt: string;
}

export default function AdminTransactionsPage() {
  const [payments, setPayments] = React.useState<AdminPaymentRow[]>([]);
  const [totalValidRevenue, setTotalValidRevenue] = React.useState(0);
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let active = true;
    const qs = statusFilter !== "all" ? `?status=${encodeURIComponent(statusFilter)}` : "";
    apiFetch<{ payments: AdminPaymentRow[]; totalValidRevenue: number }>(
      `/admin/payments${qs}`
    )
      .then((res) => {
        if (!active || !res) return;
        setPayments(res.payments || []);
        setTotalValidRevenue(res.totalValidRevenue || 0);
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
            <h1 className="text-2xl font-bold tracking-tight">Transactions</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              All SSLCommerz payment records across the platform.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {["all", "VALID", "FAILED", "CANCELLED"].map((s) => (
              <Button
                key={s}
                size="sm"
                variant={statusFilter === s ? "default" : "outline"}
                onClick={() => {
                  setLoading(true);
                  setStatusFilter(s);
                }}
              >
                {s}
              </Button>
            ))}
          </div>
        </div>

        <div className="mt-5 flex items-center gap-3 rounded-2xl border border-border bg-surface p-4 shadow-sm">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Wallet className="h-5 w-5" />
          </span>
          <div>
            <p className="text-xs font-medium text-muted-foreground">
              Total Valid Revenue (BDT)
            </p>
            <p className="text-xl font-extrabold text-primary">৳{totalValidRevenue}</p>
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
                  <th className="px-4 py-3">Transaction ID</th>
                  <th className="px-4 py-3">Buyer</th>
                  <th className="px-4 py-3">Operator</th>
                  <th className="px-4 py-3">Crop</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Method</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {payments.map((p) => (
                  <tr key={p._id}>
                    <td className="px-4 py-3 font-mono text-xs">{p.tranId}</td>
                    <td className="px-4 py-3 text-muted-foreground">{p.buyerEmail}</td>
                    <td className="px-4 py-3 text-muted-foreground">{p.operatorEmail}</td>
                    <td className="px-4 py-3 font-medium">{p.cropName}</td>
                    <td className="px-4 py-3 font-bold text-primary">৳{p.amount}</td>
                    <td className="px-4 py-3 text-muted-foreground">{p.cardType || "—"}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={p.status} />
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {new Date(p.createdAt).toLocaleDateString()}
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
