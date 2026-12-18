"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertTriangle, CheckCircle2, Loader2 } from "lucide-react";
import { PublicShell } from "@/components/layout/public-shell";
import { RoleGuard } from "@/components/auth/role-guard";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api-client";
import { useLanguage } from "@/contexts/language-context";

interface OrderDetailPayload {
  order: {
    batchTitle: string;
    quantityKg: number;
    totalAmount: number;
    tranId: string;
    status: string;
    paymentStatus: string;
  };
}

function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  const { t } = useLanguage();
  const tranId = searchParams.get("tranId") || "";
  const refundParam = searchParams.get("refundPending") === "true";

  const [data, setData] = React.useState<OrderDetailPayload["order"] | null>(null);
  const [loading, setLoading] = React.useState(Boolean(tranId));

  React.useEffect(() => {
    if (!tranId) return;
    let active = true;

    apiFetch<OrderDetailPayload>(`/orders/by-tran/${encodeURIComponent(tranId)}`)
      .then((res) => {
        if (active && res?.order) setData(res.order);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [tranId]);

  const isRefundPending = refundParam || data?.paymentStatus === "refund_pending";

  return (
    <section className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-4 py-16">
      <div className="w-full rounded-2xl border border-border bg-surface p-8 text-center shadow-sm">
        {loading ? (
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
        ) : (
          <>
            {isRefundPending ? (
              <AlertTriangle className="mx-auto h-12 w-12 text-amber-500" />
            ) : (
              <CheckCircle2 className="mx-auto h-12 w-12 text-primary" />
            )}

            <h1 className="mt-4 text-2xl font-extrabold">
              {isRefundPending ? t.payment.refundTitle : t.payment.successTitle}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {isRefundPending ? t.payment.refundSubtitle : t.payment.successSubtitle}
            </p>

            {data && (
              <div className="mt-6 space-y-2 rounded-xl border border-border bg-background p-4 text-left text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{t.payment.batchLabel}</span>
                  <span className="font-semibold">{data.batchTitle}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{t.payment.quantityLabel}</span>
                  <span className="font-semibold">{data.quantityKg} kg</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{t.payment.amountLabel}</span>
                  <span className="font-semibold text-primary">৳{data.totalAmount}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{t.payment.tranIdLabel}</span>
                  <span className="font-mono text-xs">{data.tranId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{t.payment.statusLabel}</span>
                  <span className="font-semibold uppercase">{data.status}</span>
                </div>
              </div>
            )}

            <Link href="/dashboard/user" className="mt-6 block">
              <Button className="w-full">{t.payment.myOrdersBtn}</Button>
            </Link>
          </>
        )}
      </div>
    </section>
  );
}

export default function PaymentSuccessPage() {
  return (
    <PublicShell>
      <RoleGuard allowedRoles={["user"]}>
        <React.Suspense
          fallback={
            <div className="flex flex-1 items-center justify-center p-16">
              <Loader2 className="h-7 w-7 animate-spin text-primary" />
            </div>
          }
        >
          <PaymentSuccessContent />
        </React.Suspense>
      </RoleGuard>
    </PublicShell>
  );
}
