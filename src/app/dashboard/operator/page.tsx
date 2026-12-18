"use client";

import * as React from "react";
import Link from "next/link";
import { AlertTriangle, Layers, Loader2, Package, PlusCircle, Wallet } from "lucide-react";
import { RoleGuard } from "@/components/auth/role-guard";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api-client";
import { useSession } from "@/lib/auth-client";

interface OperatorStats {
  totalBatches: number;
  openBatches: number;
  totalKgSold: number;
  totalRevenue: number;
}

export default function OperatorDashboardOverview() {
  const { data: session } = useSession();
  const isVerified = Boolean(
    (session?.user as { isVerified?: boolean } | undefined)?.isVerified
  );

  const [stats, setStats] = React.useState<OperatorStats | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let active = true;
    apiFetch<{ stats: OperatorStats }>("/operator/stats")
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
    { label: "Total Batches", value: stats?.totalBatches ?? 0, icon: Layers },
    { label: "Open Batches", value: stats?.openBatches ?? 0, icon: Package },
    { label: "Total Kg Sold", value: `${stats?.totalKgSold ?? 0} kg`, icon: Package },
    { label: "Total Revenue (BDT)", value: `৳${stats?.totalRevenue ?? 0}`, icon: Wallet },
  ];

  return (
    <RoleGuard allowedRoles={["operator"]}>
      <DashboardShell role="operator">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Operator Overview</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Monitor your harvest batches, kg sold, and validated revenue.
            </p>
          </div>
          {isVerified && (
            <Link href="/dashboard/operator/add-batch">
              <Button>
                <PlusCircle className="h-4 w-4" />
                Add a Batch
              </Button>
            </Link>
          )}
        </div>

        {!isVerified && (
          <div className="mt-5 flex items-center gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <span>
              Your account is waiting for admin verification. You can create batches after you are verified.
            </span>
          </div>
        )}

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
