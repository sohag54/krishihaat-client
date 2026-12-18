"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  Loader2,
  MapPin,
  Package,
  Star,
  Store,
  Truck,
} from "lucide-react";
import { toast } from "sonner";
import { PublicShell } from "@/components/layout/public-shell";
import { Button } from "@/components/ui/button";
import { useSession } from "@/lib/auth-client";
import { apiFetch } from "@/lib/api-client";
import { useLanguage } from "@/contexts/language-context";
import { BANGLADESH_DISTRICTS } from "@/constants/districts";
import { computeLiveTotal, validatePreOrderQuantity } from "@/lib/order-validation";
import type { BatchDetailResponse } from "@/types/krishihaat";

export default function BatchDetailsPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { data: session } = useSession();
  const { t } = useLanguage();

  const [data, setData] = React.useState<BatchDetailResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [notFoundError, setNotFoundError] = React.useState(false);
  const [isHarvestPassed, setIsHarvestPassed] = React.useState(false);

  const [showOrderForm, setShowOrderForm] = React.useState(false);
  const [buyerPhone, setBuyerPhone] = React.useState("");
  const [deliveryDistrict, setDeliveryDistrict] = React.useState("");
  const [deliveryAddress, setDeliveryAddress] = React.useState("");
  const [quantityInput, setQuantityInput] = React.useState("");
  const [submittingOrder, setSubmittingOrder] = React.useState(false);

  React.useEffect(() => {
    const baseUrl =
      process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:5000/api";
    let active = true;

    fetch(`${baseUrl.replace(/\/$/, "")}/batches/${params.id}`)
      .then(async (res) => {
        if (res.status === 404 || res.status === 400) {
          if (active) setNotFoundError(true);
          return null;
        }
        return res.ok ? res.json() : null;
      })
      .then((json: BatchDetailResponse | null) => {
        if (active && json?.batch) {
          setData(json);
          setIsHarvestPassed(new Date(json.batch.harvestDate).getTime() <= Date.now());
          setQuantityInput(String(json.batch.minOrderKg));
        }
      })
      .catch(() => {
        if (active) setNotFoundError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [params.id]);

  if (loading) {
    return (
      <PublicShell>
        <div className="flex flex-1 items-center justify-center p-16">
          <Loader2 className="h-7 w-7 animate-spin text-primary" />
        </div>
      </PublicShell>
    );
  }

  if (notFoundError || !data?.batch) {
    return (
      <PublicShell>
        <div className="mx-auto flex max-w-xl flex-1 flex-col items-center justify-center px-4 py-20 text-center">
          <h1 className="text-2xl font-bold">{t.batchDetail.notFoundTitle}</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {t.batchDetail.notFoundDesc}
          </p>
          <Link href="/batches" className="mt-6">
            <Button>{t.batchDetail.backBtn}</Button>
          </Link>
        </div>
      </PublicShell>
    );
  }

  const { batch, farmRating, reviewCount, reviews } = data;
  const sessionUser = session?.user as
    | { name?: string; email?: string; role?: string }
    | undefined;
  const userRole = sessionUser?.role;
  const isSoldOut = batch.availableKg <= 0;
  const isClosed = batch.status !== "open";
  const soldKg = Math.max(0, batch.totalKg - batch.availableKg);
  const progressPct =
    batch.totalKg > 0 ? Math.min(100, Math.round((soldKg / batch.totalKg) * 100)) : 0;

  let disabledReason: string | null = null;
  if (isSoldOut) disabledReason = t.batchDetail.disabledSoldOut;
  else if (isClosed) {
    disabledReason = `${t.batchDetail.disabledClosedPrefix} ${batch.status} ${t.batchDetail.disabledClosedSuffix}`;
  } else if (isHarvestPassed) disabledReason = t.batchDetail.disabledHarvestPassed;
  else if (userRole === "operator" || userRole === "admin") {
    disabledReason = t.batchDetail.disabledOnlyBuyers;
  }

  const parsedQty = Number(quantityInput);
  const qtyErrorCode = validatePreOrderQuantity(
    quantityInput,
    batch.minOrderKg,
    batch.availableKg
  );
  const qtyError =
    qtyErrorCode === "INVALID_INTEGER"
      ? t.orderForm.qtyInvalidInteger
      : qtyErrorCode === "MIN_ORDER"
        ? `${t.orderForm.qtyMinErrorPrefix} ${batch.minOrderKg} kg.`
        : qtyErrorCode === "MAX_STOCK"
          ? `${t.orderForm.qtyMaxErrorPrefix} ${batch.availableKg} kg.`
          : null;
  const subtotal =
    Number.isInteger(parsedQty) && parsedQty > 0
      ? parsedQty * batch.pricePerKg
      : 0;
  const liveTotal = computeLiveTotal(
    Number.isInteger(parsedQty) && parsedQty > 0 ? parsedQty : 0,
    batch.pricePerKg,
    batch.deliveryCharge
  );

  function handlePreOrderClick() {
    if (!session?.user) {
      router.push(`/login?callbackUrl=/batches/${batch._id}`);
      return;
    }
    const u = session.user as { phone?: string; district?: string; address?: string };
    if (u.phone && !buyerPhone) setBuyerPhone(u.phone);
    if (u.district && !deliveryDistrict) setDeliveryDistrict(u.district);
    if (u.address && !deliveryAddress) setDeliveryAddress(u.address);
    setShowOrderForm(true);
  }

  async function handleOrderSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (qtyError) {
      toast.error(qtyError);
      return;
    }
    if (!buyerPhone.trim() || !deliveryDistrict || !deliveryAddress.trim()) {
      toast.error(t.orderForm.requiredFieldsError);
      return;
    }

    setSubmittingOrder(true);
    try {
      const result = await apiFetch<{ gatewayUrl: string }>("/orders", {
        method: "POST",
        body: JSON.stringify({
          batchId: batch._id,
          quantityKg: parsedQty,
          buyerPhone: buyerPhone.trim(),
          deliveryDistrict,
          deliveryAddress: deliveryAddress.trim(),
        }),
      });

      if (!result?.gatewayUrl) {
        throw new Error(t.orderForm.gatewayUrlError);
      }

      window.location.assign(result.gatewayUrl);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : t.orderForm.initFailedError
      );
      setSubmittingOrder(false);
    }
  }

  return (
    <PublicShell>
      <section className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
        <Link
          href="/batches"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" />
          {t.batchDetail.backLink}
        </Link>

        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-2">
          {/* Large Image */}
          <div className="overflow-hidden rounded-2xl border border-border bg-surface">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={batch.image}
              alt={batch.title}
              className="aspect-[4/3] w-full object-cover"
            />
          </div>

          {/* Details & Pre-order CTA */}
          <div className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-6 sm:p-8">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                  {batch.cropName} · {batch.category}
                </span>
                {isSoldOut && (
                  <span className="rounded-full bg-red-600 px-3 py-1 text-xs font-semibold text-white">
                    {t.batchDetail.soldOut}
                  </span>
                )}
              </div>

              <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
                {batch.title}
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                {batch.description}
              </p>

              <div className="mt-6 grid grid-cols-2 gap-4 rounded-xl border border-border bg-background p-4 text-sm">
                <div>
                  <span className="text-xs text-muted-foreground">
                    {t.batchDetail.pricePerKg}
                  </span>
                  <p className="text-xl font-bold text-primary">৳{batch.pricePerKg}</p>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground">
                    {t.batchDetail.minOrder}
                  </span>
                  <p className="text-lg font-bold">{batch.minOrderKg} kg</p>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <MapPin className="h-4 w-4 text-primary" />
                  <span>{batch.district}</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Calendar className="h-4 w-4 text-primary" />
                  <span>{new Date(batch.harvestDate).toLocaleDateString()}</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Truck className="h-4 w-4 text-primary" />
                  <span>
                    {t.batchDetail.deliveryPrefix} ৳{batch.deliveryCharge}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Package className="h-4 w-4 text-primary" />
                  <span>
                    {batch.availableKg} / {batch.totalKg} {t.batchDetail.leftText}
                  </span>
                </div>
              </div>

              {/* Availability Progress Bar */}
              <div className="mt-4">
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>
                    {t.batchDetail.preOrderedPrefix} {soldKg} kg
                  </span>
                  <span>
                    {progressPct}
                    {t.batchDetail.claimedSuffix}
                  </span>
                </div>
                <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-accent">
                  <div
                    className="h-full rounded-full bg-primary transition-all"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>

              {/* Operator Summary */}
              <div className="mt-6 flex items-center justify-between rounded-xl border border-border bg-background p-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <Store className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-bold">{batch.farmName}</p>
                    <p className="text-xs text-muted-foreground">
                      {batch.operatorName} · {batch.district}
                    </p>
                  </div>
                </div>
                {farmRating && reviewCount > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                    <Star className="h-3.5 w-3.5 fill-current" />
                    {farmRating} ({reviewCount})
                  </span>
                )}
              </div>
            </div>

            {/* Pre-order Now CTA */}
            <div className="mt-6">
              {disabledReason ? (
                <div className="space-y-2">
                  <Button className="w-full" disabled>
                    {t.batchDetail.preOrderNow}
                  </Button>
                  <p className="text-center text-xs font-medium text-destructive">
                    {disabledReason}
                  </p>
                </div>
              ) : !showOrderForm ? (
                <Button className="w-full" size="lg" onClick={handlePreOrderClick}>
                  {session?.user
                    ? t.batchDetail.preOrderNow
                    : t.batchDetail.loginToPreOrder}
                </Button>
              ) : null}
            </div>
          </div>
        </div>

        {/* Buyer Pre-Order Form */}
        {showOrderForm && !disabledReason && sessionUser && (
          <form
            onSubmit={handleOrderSubmit}
            className="mt-8 rounded-2xl border border-border bg-surface p-6 shadow-sm sm:p-8"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold">{t.orderForm.title}</h2>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowOrderForm(false)}
              >
                {t.orderForm.cancelBtn}
              </Button>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium">{t.orderForm.buyerName}</label>
                <input
                  type="text"
                  readOnly
                  value={sessionUser.name || ""}
                  className="mt-1 w-full rounded-lg border border-border bg-accent px-3 py-2 text-sm text-muted-foreground"
                />
              </div>

              <div>
                <label className="block text-sm font-medium">{t.orderForm.buyerEmail}</label>
                <input
                  type="email"
                  readOnly
                  value={sessionUser.email || ""}
                  className="mt-1 w-full rounded-lg border border-border bg-accent px-3 py-2 text-sm text-muted-foreground"
                />
              </div>

              <div>
                <label className="block text-sm font-medium">{t.orderForm.phone}</label>
                <input
                  type="tel"
                  required
                  value={buyerPhone}
                  onChange={(e) => setBuyerPhone(e.target.value)}
                  placeholder={t.orderForm.phonePlaceholder}
                  className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div>
                <label className="block text-sm font-medium">{t.orderForm.district}</label>
                <select
                  required
                  value={deliveryDistrict}
                  onChange={(e) => setDeliveryDistrict(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="">{t.orderForm.selectDistrict}</option>
                  {BANGLADESH_DISTRICTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-sm font-medium">{t.orderForm.address}</label>
                <input
                  type="text"
                  required
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder={t.orderForm.addressPlaceholder}
                  className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div>
                <label className="block text-sm font-medium">{t.orderForm.quantity}</label>
                <input
                  type="number"
                  required
                  step={1}
                  min={batch.minOrderKg}
                  max={batch.availableKg}
                  value={quantityInput}
                  onChange={(e) => setQuantityInput(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                />
                {qtyError && (
                  <p className="mt-1 text-xs text-destructive">{qtyError}</p>
                )}
              </div>

              <div className="rounded-xl border border-border bg-background p-4 text-sm">
                <div className="flex justify-between text-muted-foreground">
                  <span>
                    {t.orderForm.summarySubtotal} ({Number.isInteger(parsedQty) && parsedQty > 0 ? parsedQty : 0} × ৳{batch.pricePerKg})
                  </span>
                  <span>৳{subtotal}</span>
                </div>
                <div className="mt-1.5 flex justify-between text-muted-foreground">
                  <span>{t.orderForm.summaryDelivery}</span>
                  <span>৳{batch.deliveryCharge}</span>
                </div>
                <div className="mt-2 flex justify-between border-t border-border pt-2 text-base font-bold text-foreground">
                  <span>{t.orderForm.summaryTotal}</span>
                  <span className="text-primary">৳{liveTotal}</span>
                </div>
              </div>
            </div>

            <Button
              type="submit"
              size="lg"
              className="mt-6 w-full"
              disabled={submittingOrder || Boolean(qtyError)}
            >
              {submittingOrder && <Loader2 className="h-4 w-4 animate-spin" />}
              {submittingOrder ? t.orderForm.submittingBtn : t.orderForm.submitBtn}
            </Button>
          </form>
        )}

        {/* Recent Farm/Batch Reviews */}
        {reviews.length > 0 && (
          <div className="mt-10 rounded-2xl border border-border bg-surface p-6">
            <h2 className="text-lg font-bold">{t.batchDetail.reviewsTitle}</h2>
            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
              {reviews.map((rev, i) => (
                <div key={i} className="rounded-xl border border-border bg-background p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">{rev.buyerName}</span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600">
                      <Star className="h-3.5 w-3.5 fill-current" />
                      {rev.rating}/5
                    </span>
                  </div>
                  {rev.comment && (
                    <p className="mt-1.5 text-sm text-muted-foreground">{rev.comment}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </PublicShell>
  );
}
