"use client";

import * as React from "react";
import Link from "next/link";
import { Loader2, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { RoleGuard } from "@/components/auth/role-guard";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api-client";

interface BuyerOrder {
  _id: string;
  batchTitle: string;
  farmName: string;
  image: string;
  quantityKg: number;
  totalAmount: number;
  harvestDate: string;
  status: string;
  paymentStatus: string;
  tranId: string;
}

const STATUS_FILTERS = [
  "all",
  "confirmed",
  "dispatched",
  "delivered",
  "cancelled",
  "failed",
] as const;

export default function UserOrdersPage() {
  const [orders, setOrders] = React.useState<BuyerOrder[]>([]);
  const [filter, setFilter] = React.useState<string>("all");
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let active = true;
    const query = filter !== "all" ? `?status=${encodeURIComponent(filter)}` : "";
    apiFetch<{ orders: BuyerOrder[] }>(`/orders/my${query}`)
      .then((res) => {
        if (active && res?.orders) setOrders(res.orders);
      })
      .catch((err) => {
        if (active) {
          setOrders([]);
          toast.error(err instanceof Error ? err.message : "Failed to load orders.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filter]);

  return (
    <RoleGuard allowedRoles={["user"]}>
      <DashboardShell role="user">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">My Orders</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              View your harvest pre-orders and delivery progress.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {STATUS_FILTERS.map((s) => (
              <Button
                key={s}
                size="sm"
                variant={filter === s ? "default" : "outline"}
                onClick={() => {
                  setLoading(true);
                  setFilter(s);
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
        ) : orders.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-border bg-surface p-12 text-center">
            <ShoppingBag className="mx-auto h-10 w-10 text-muted-foreground" />
            <p className="mt-3 font-semibold">No orders found</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Browse open harvest batches to place your first pre-order.
            </p>
            <Link href="/batches" className="mt-5 inline-block">
              <Button>Browse Harvests</Button>
            </Link>
          </div>
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="mt-6 space-y-3 md:hidden">
              {orders.map((order) => (
                <div
                  key={order._id}
                  className="rounded-2xl border border-border bg-surface p-4 shadow-sm"
                >
                  <div className="flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={order.image}
                      alt={order.batchTitle}
                      className="h-12 w-16 rounded-lg object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{order.batchTitle}</p>
                      <p className="text-xs text-muted-foreground">{order.farmName}</p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-sm">
                    <span>{order.quantityKg} kg</span>
                    <span className="font-bold text-primary">৳{order.totalAmount}</span>
                    <span className="text-xs text-muted-foreground">
                      {new Date(order.harvestDate).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <StatusBadge status={order.status} />
                    <StatusBadge status={order.paymentStatus} />
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="mt-6 hidden overflow-x-auto rounded-2xl border border-border bg-surface shadow-sm md:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-background text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Batch</th>
                    <th className="px-4 py-3">Farm</th>
                    <th className="px-4 py-3">Kg</th>
                    <th className="px-4 py-3">Total</th>
                    <th className="px-4 py-3">Harvest Date</th>
                    <th className="px-4 py-3">Order Status</th>
                    <th className="px-4 py-3">Payment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {orders.map((order) => (
                    <tr key={order._id}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={order.image}
                            alt={order.batchTitle}
                            className="h-10 w-14 rounded-lg object-cover"
                          />
                          <span className="font-semibold">{order.batchTitle}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{order.farmName}</td>
                      <td className="px-4 py-3 font-medium">{order.quantityKg} kg</td>
                      <td className="px-4 py-3 font-bold text-primary">৳{order.totalAmount}</td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {new Date(order.harvestDate).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={order.status} />
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={order.paymentStatus} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </DashboardShell>
    </RoleGuard>
  );
}
