"use client";

import * as React from "react";
import { Loader2, Layers, ShieldAlert, Users, Wallet } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { RoleGuard } from "@/components/auth/role-guard";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { apiFetch } from "@/lib/api-client";

interface AdminStats {
  totalUsers: number;
  totalOperators: number;
  pendingOperators: number;
  totalBatches: number;
  totalRevenue: number;
  chartData: Array<{ name: string; revenue: number; transactions: number }>;
}

export default function AdminDashboardOverview() {
  const [stats, setStats] = React.useState<AdminStats | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let active = true;
    apiFetch<{ stats: AdminStats }>("/admin/stats")
      .then((res) => {
        if (active && res?.stats) setStats(res.stats);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const cards = [
    { label: "Total Users", value: stats?.totalUsers ?? 0, icon: Users },
    {
      label: "Total Operators",
      value: `${stats?.totalOperators ?? 0} (${stats?.pendingOperators ?? 0} pending)`,
      icon: ShieldAlert,
    },
    { label: "Total Batches", value: stats?.totalBatches ?? 0, icon: Layers },
    { label: "Total Revenue (BDT)", value: `৳${stats?.totalRevenue ?? 0}`, icon: Wallet },
  ];

  return (
    <RoleGuard allowedRoles={["admin"]}>
      <DashboardShell role="admin">
        <h1 className="text-2xl font-bold tracking-tight">Admin Overview Analytics</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Platform-wide users, operator verifications, batches, and validated revenue.
        </p>

        {loading ? (
          <div className="mt-8 flex justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : (
          <>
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

            <div className="mt-8 rounded-2xl border border-border bg-surface p-6 shadow-sm">
              <h2 className="text-lg font-bold">Valid Revenue by Crop (BDT)</h2>
              {stats?.chartData && stats.chartData.length > 0 ? (
                <div className="mt-4 h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stats.chartData}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                      <XAxis dataKey="name" fontSize={12} />
                      <YAxis fontSize={12} />
                      <Tooltip />
                      <Bar dataKey="revenue" fill="#15803d" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="mt-4 text-sm text-muted-foreground">
                  No validated payment data available for charting yet.
                </p>
              )}
            </div>
          </>
        )}
      </DashboardShell>
    </RoleGuard>
  );
}
