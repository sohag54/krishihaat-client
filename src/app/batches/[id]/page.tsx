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
import type { BatchDetailResponse } from "@/types/krishihaat";

export default function BatchDetailsPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { data: session } = useSession();

  const [data, setData] = React.useState<BatchDetailResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [notFoundError, setNotFoundError] = React.useState(false);
  const [isHarvestPassed, setIsHarvestPassed] = React.useState(false);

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
          <h1 className="text-2xl font-bold">Harvest Batch Not Found</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            The requested batch does not exist or could not be loaded.
          </p>
          <Link href="/batches" className="mt-6">
            <Button>Back to Harvest Batches</Button>
          </Link>
        </div>
      </PublicShell>
    );
  }

  const { batch, farmRating, reviewCount, reviews } = data;
  const userRole = (session?.user as { role?: string } | undefined)?.role;
  const isSoldOut = batch.availableKg <= 0;
  const isClosed = batch.status !== "open";
  const soldKg = Math.max(0, batch.totalKg - batch.availableKg);
  const progressPct =
    batch.totalKg > 0 ? Math.min(100, Math.round((soldKg / batch.totalKg) * 100)) : 0;

  let disabledReason: string | null = null;
  if (isSoldOut) disabledReason = "This batch is Sold Out.";
  else if (isClosed) disabledReason = `Batch is ${batch.status} and no longer accepting orders.`;
  else if (isHarvestPassed) disabledReason = "Harvest date has passed; orders are closed.";
  else if (userRole === "operator" || userRole === "admin") {
    disabledReason = "Only buyers can place orders.";
  }

  function handlePreOrderClick() {
    if (!session?.user) {
      router.push(`/login?callbackUrl=/batches/${batch._id}`);
      return;
    }
    toast.info("Pre-order checkout & SSLCommerz payment will be enabled in Phase 3.");
  }

  return (
    <PublicShell>
      <section className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
        <Link
          href="/batches"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Harvest Batches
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
                    Sold Out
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
                  <span className="text-xs text-muted-foreground">Price per kg</span>
                  <p className="text-xl font-bold text-primary">৳{batch.pricePerKg}</p>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground">Minimum Order</span>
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
                  <span>Delivery: ৳{batch.deliveryCharge}</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Package className="h-4 w-4 text-primary" />
                  <span>
                    {batch.availableKg} / {batch.totalKg} kg left
                  </span>
                </div>
              </div>

              {/* Availability Progress Bar */}
              <div className="mt-4">
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Pre-ordered: {soldKg} kg</span>
                  <span>{progressPct}% claimed</span>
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
                    Pre-order Now
                  </Button>
                  <p className="text-center text-xs font-medium text-destructive">
                    {disabledReason}
                  </p>
                </div>
              ) : (
                <Button className="w-full" size="lg" onClick={handlePreOrderClick}>
                  {session?.user ? "Pre-order Now" : "Login to Pre-order"}
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Recent Farm/Batch Reviews (if any) */}
        {reviews.length > 0 && (
          <div className="mt-10 rounded-2xl border border-border bg-surface p-6">
            <h2 className="text-lg font-bold">Buyer Reviews</h2>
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
