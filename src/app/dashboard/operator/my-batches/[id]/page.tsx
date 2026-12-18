"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Loader2 } from "lucide-react";
import { RoleGuard } from "@/components/auth/role-guard";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { apiFetch } from "@/lib/api-client";

interface BatchOrdersPayload {
  batch: { title: string; cropName: string };
  summary: {
    totalOrders: number;
    totalKgSold: number;
    kgLeft: number;
    revenue: number;
  };
  orders: Array<{
    _id: string;
    buyerName: string;
    buyerPhone: string;
    deliveryDistrict: string;
    deliveryAddress: string;
    quantityKg: number;
    totalAmount: number;
    status: string;
    paymentStatus: string;
  }>;
}

export default function OperatorBatchOrdersPage() {
  const params = useParams<{ id: string }>();
  const [data, setData] = React.useState<BatchOrdersPayload | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let active = true;
    apiFetch<BatchOrdersPayload>(`/batches/${params.id}/orders`)
      .then((res) => {
        if (active) setData(res);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [params.id]);

  return (
    <RoleGuard allowedRoles={["operator"]}>
      <DashboardShell role="operator">
        <Link
          href="/dashboard/operator/my-batches"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to My Batches
        </Link>

        {loading ? (
          <div className="mt-8 flex justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : !data ? (
          <p className="mt-6 text-sm text-destructive">Failed to load batch orders.</p>
        ) : (
          <>
            <h1 className="mt-4 text-2xl font-bold tracking-tight">{data.batch.title} — Orders</h1>

            <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="rounded-xl border border-border bg-surface p-4">
                <span className="text-xs text-muted-foreground">Total Orders</span>
                <p className="mt-1 text-xl font-bold">{data.summary.totalOrders}</p>
              </div>
              <div className="rounded-xl border border-border bg-surface p-4">
                <span className="text-xs text-muted-foreground">Total Kg Sold</span>
                <p className="mt-1 text-xl font-bold">{data.summary.totalKgSold} kg</p>
              </div>
              <div className="rounded-xl border border-border bg-surface p-4">
                <span className="text-xs text-muted-foreground">Kg Left</span>
                <p className="mt-1 text-xl font-bold">{data.summary.kgLeft} kg</p>
              </div>
              <div className="rounded-xl border border-border bg-surface p-4">
                <span className="text-xs text-muted-foreground">Revenue</span>
                <p className="mt-1 text-xl font-bold text-primary">৳{data.summary.revenue}</p>
              </div>
            </div>

            <div className="mt-6 overflow-x-auto rounded-2xl border border-border bg-surface shadow-sm">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-background text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Buyer</th>
                    <th className="px-4 py-3">Phone</th>
                    <th className="px-4 py-3">Delivery District & Address</th>
                    <th className="px-4 py-3">Kg</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Order Status</th>
                    <th className="px-4 py-3">Payment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.orders.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                        No orders placed for this batch yet.
                      </td>
                    </tr>
                  ) : (
                    data.orders.map((o) => (
                      <tr key={o._id}>
                        <td className="px-4 py-3 font-semibold">{o.buyerName}</td>
                        <td className="px-4 py-3 text-muted-foreground">{o.buyerPhone}</td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {o.deliveryDistrict} — {o.deliveryAddress}
                        </td>
                        <td className="px-4 py-3 font-medium">{o.quantityKg} kg</td>
                        <td className="px-4 py-3 font-bold text-primary">৳{o.totalAmount}</td>
                        <td className="px-4 py-3">
                          <StatusBadge status={o.status} />
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={o.paymentStatus} />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </DashboardShell>
    </RoleGuard>
  );
}
