"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  Loader2,
  XCircle,
} from "lucide-react";
import { PublicShell } from "@/components/layout/public-shell";
import { RoleGuard } from "@/components/auth/role-guard";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api-client";
import { useLanguage } from "@/contexts/language-context";
import { downloadOrderInvoicePdf } from "@/lib/invoice-pdf";

interface OrderDetailPayload {
  order: {
    batchTitle: string;
    cropName?: string;
    farmName?: string;
    harvestDate?: string;
    buyerName?: string;
    buyerEmail?: string;
    buyerPhone?: string;
    deliveryAddress?: string;
    deliveryDistrict?: string;
    quantityKg: number;
    pricePerKg?: number;
    deliveryCharge?: number;
    totalAmount: number;
    tranId: string;
    status: string;
    paymentStatus: string;
    createdAt?: string;
  };
}

function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  const { t } = useLanguage();
  const tranId = searchParams.get("tranId")?.trim() || "";

  const [data, setData] = React.useState<OrderDetailPayload["order"] | null>(null);
  const [lookupError, setLookupError] = React.useState(!tranId);
  const [loading, setLoading] = React.useState(Boolean(tranId));

  React.useEffect(() => {
    if (!tranId) return;
    let active = true;

    apiFetch<OrderDetailPayload>(`/orders/by-tran/${encodeURIComponent(tranId)}`)
      .then((res) => {
        if (!active) return;
        if (res?.order) {
          setData(res.order);
        } else {
          setLookupError(true);
        }
      })
      .catch(() => {
        if (active) setLookupError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [tranId]);

  const isPaid = data?.paymentStatus === "paid";
  const isRefundPending = data?.paymentStatus === "refund_pending";

  return (
    <section className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-4 py-16">
      <div className="w-full rounded-2xl border border-border bg-surface p-8 text-center shadow-sm">
        {loading ? (
          <div className="space-y-3 py-4">
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">{t.payment.verifying}</p>
          </div>
        ) : lookupError || !data ? (
          <>
            <XCircle className="mx-auto h-12 w-12 text-destructive" />
            <h1 className="mt-4 text-2xl font-extrabold">{t.payment.errorTitle}</h1>
            <p className="mt-2 text-sm text-muted-foreground">{t.payment.errorSubtitle}</p>
            <div className="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Link href="/dashboard/user">
                <Button className="w-full">{t.payment.myOrdersBtn}</Button>
              </Link>
              <Link href="/batches">
                <Button variant="outline" className="w-full">
                  {t.payment.browseBatchesBtn}
                </Button>
              </Link>
            </div>
          </>
        ) : (
          <>
            {isPaid ? (
              <CheckCircle2 className="mx-auto h-12 w-12 text-primary" />
            ) : isRefundPending ? (
              <AlertTriangle className="mx-auto h-12 w-12 text-amber-500" />
            ) : (
              <Clock className="mx-auto h-12 w-12 text-muted-foreground" />
            )}

            <h1 className="mt-4 text-2xl font-extrabold">
              {isPaid
                ? t.payment.successTitle
                : isRefundPending
                  ? t.payment.refundTitle
                  : t.payment.pendingTitle}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {isPaid
                ? t.payment.successSubtitle
                : isRefundPending
                  ? t.payment.refundSubtitle
                  : t.payment.pendingSubtitle}
            </p>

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
                <span className="font-semibold uppercase">
                  {data.status} ({data.paymentStatus})
                </span>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              {isPaid && (
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={() => downloadOrderInvoicePdf(data)}
                >
                  <Download className="h-4 w-4" />
                  <span>{t.payment.downloadInvoice}</span>
                </Button>
              )}
              <Link href="/dashboard/user" className="w-full">
                <Button className="w-full">{t.payment.myOrdersBtn}</Button>
              </Link>
            </div>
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
