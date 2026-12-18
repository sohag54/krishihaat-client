"use client";

import * as React from "react";
import Link from "next/link";
import { Loader2, Package, ShoppingBag, Truck, Wallet } from "lucide-react";
import { RoleGuard } from "@/components/auth/role-guard";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api-client";

interface OrderSummaryItem {
  _id: string;
  quantityKg: number;
  totalAmount: number;
  status: string;
  paymentStatus: string;
}

export default function UserDashboardOverview() {
  const [orders, setOrders] = React.useState<OrderSummaryItem[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let active = true;
    apiFetch<{ orders: OrderSummaryItem[] }>("/orders/my")
      .then((res) => {
        if (active && res?.orders) setOrders(res.orders);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const totalOrders = orders.length;
  const activeOrders = orders.filter((o) =>
    ["confirmed", "dispatched"].includes(o.status)
  ).length;
  const totalKg = orders
    .filter((o) => o.paymentStatus === "paid")
    .reduce((sum, o) => sum + o.quantityKg, 0);
  const totalSpent = orders
    .filter((o) => o.paymentStatus === "paid")
    .reduce((sum, o) => sum + o.totalAmount, 0);

  const cards = [
    { label: "Total Orders", value: totalOrders, icon: ShoppingBag },
    { label: "Active Orders", value: activeOrders, icon: Truck },
    { label: "Total Kg Purchased", value: `${totalKg} kg`, icon: Package },
    { label: "Total Spent (BDT)", value: `৳${totalSpent}`, icon: Wallet },
  ];

  return (
    <RoleGuard allowedRoles={["user"]}>
      <DashboardShell role="user">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Buyer Overview</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Track your pre-orders, kg reserved, and payment history.
            </p>
          </div>
          <Link href="/batches">
            <Button>Browse Harvests</Button>
          </Link>
        </div>

        {loading ? (
          <div className="mt-8 flex justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {cards.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.label}
                  className="rounded-2xl border border-border bg-surface p-5 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-muted-foreground">
                      {card.label}
                    </span>
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Icon className="h-4 w-4" />
                    </span>
                  </div>
                  <p className="mt-3 text-2xl font-extrabold">{card.value}</p>
                </div>
              );
            })}
          </div>
        )}
      </DashboardShell>
    </RoleGuard>
  );
}
