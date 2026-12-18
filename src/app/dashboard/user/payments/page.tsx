"use client";

import * as React from "react";
import { CreditCard, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { RoleGuard } from "@/components/auth/role-guard";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { apiFetch } from "@/lib/api-client";

interface PaymentRecord {
  _id: string;
  cropName: string;
  amount: number;
  tranId: string;
  cardType?: string;
  status: string;
  createdAt: string;
}

export default function UserPaymentsPage() {
  const [payments, setPayments] = React.useState<PaymentRecord[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let active = true;
    apiFetch<{ payments: PaymentRecord[] }>("/payments/my")
      .then((res) => {
        if (active && res?.payments) setPayments(res.payments);
      })
      .catch((err) => {
        if (active) toast.error(err instanceof Error ? err.message : "Failed to load payments.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <RoleGuard allowedRoles={["user"]}>
      <DashboardShell role="user">
        <h1 className="text-2xl font-bold tracking-tight">Payment History</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          All SSLCommerz transactions associated with your account.
        </p>

        {loading ? (
          <div className="mt-8 flex justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : payments.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-border bg-surface p-12 text-center">
            <CreditCard className="mx-auto h-10 w-10 text-muted-foreground" />
            <p className="mt-3 font-semibold">No payment records yet</p>
          </div>
        ) : (
          <div className="mt-6 overflow-x-auto rounded-2xl border border-border bg-surface shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-background text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Crop</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Transaction ID</th>
                  <th className="px-4 py-3">Method</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {payments.map((p) => (
                  <tr key={p._id}>
                    <td className="px-4 py-3 font-medium">{p.cropName}</td>
                    <td className="px-4 py-3 font-bold text-primary">৳{p.amount}</td>
                    <td className="px-4 py-3 font-mono text-xs">{p.tranId}</td>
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
