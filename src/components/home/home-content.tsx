"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  ArrowRight,
  CheckCircle2,
  CreditCard,
  PackageCheck,
  ShieldCheck,
  Sprout,
  Truck,
  Users,
} from "lucide-react";
import type { BatchItem, BatchesResponse } from "@/types/krishihaat";
import { BatchCard } from "@/components/batches/batch-card";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/language-context";

export function HomeContent() {
  const { t } = useLanguage();
  const [batches, setBatches] = React.useState<BatchItem[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    const baseUrl =
      process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:5000/api";
    let active = true;

    fetch(`${baseUrl.replace(/\/$/, "")}/batches?inStockOnly=true&limit=6`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: BatchesResponse | null) => {
        if (active && data?.batches) {
          setBatches(data.batches);
        }
      })
      .catch(() => {
        // Gracefully show empty state if server is offline during static build/preview
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const steps = [
    { icon: Sprout, title: t.home.step1Title, desc: t.home.step1Desc },
    { icon: PackageCheck, title: t.home.step2Title, desc: t.home.step2Desc },
    { icon: CreditCard, title: t.home.step3Title, desc: t.home.step3Desc },
    { icon: Truck, title: t.home.step4Title, desc: t.home.step4Desc },
  ];

  const trustPoints = [
    {
      icon: ShieldCheck,
      title: "Verified Farmer Cooperatives",
      desc: "Every operator is manually verified by KrishiHaat Admin before listing any harvest.",
    },
    {
      icon: Users,
      title: "Zero Middlemen Markup",
      desc: "Farmers receive fair pre-harvest capital while buyers pay transparent source prices.",
    },
    {
      icon: CheckCircle2,
      title: "Origin & Harvest Traceability",
      desc: "Know the exact growing district, harvest date, and farm group behind every kg.",
    },
  ];

  return (
    <>
      {/* 1. Hero / Banner Section */}
      <section className="border-b border-border bg-gradient-to-br from-emerald-50 via-background to-amber-50/60 dark:from-emerald-950/30 dark:via-background dark:to-amber-950/20">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-24">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="max-w-3xl"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3.5 py-1 text-xs font-semibold text-primary">
              <Sprout className="h-3.5 w-3.5" />
              {t.hero.badge}
            </span>
            <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl">
              {t.hero.title}
            </h1>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg">
              {t.hero.subtitle}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/batches">
                <Button size="lg">
                  {t.hero.browseBtn}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/register">
                <Button size="lg" variant="outline">
                  {t.hero.sellBtn}
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. Dynamic Section: 6 Latest Open In-Stock Batches */}
      <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              {t.home.latestTitle}
            </h2>
            <p className="mt-1.5 text-sm text-muted-foreground sm:text-base">
              {t.home.latestSubtitle}
            </p>
          </div>
          <Link href="/batches">
            <Button variant="outline" size="sm">
              {t.home.viewAll}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>

        {loading ? (
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-96 animate-pulse rounded-2xl border border-border bg-surface"
              />
            ))}
          </div>
        ) : batches.length > 0 ? (
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {batches.map((batch, idx) => (
              <BatchCard key={batch._id} batch={batch} index={idx} />
            ))}
          </div>
        ) : (
          <div className="mt-8 rounded-2xl border border-dashed border-border bg-surface p-10 text-center">
            <Sprout className="mx-auto h-10 w-10 text-muted-foreground" />
            <p className="mt-3 font-medium text-foreground">
              No open harvest batches available right now.
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Check back soon or browse all listings.
            </p>
          </div>
        )}
      </section>

      {/* 3. Extra Section 1: How KrishiHaat Works */}
      <section className="border-y border-border bg-surface">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <div className="text-center">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              {t.home.howTitle}
            </h2>
            <p className="mt-1.5 text-sm text-muted-foreground sm:text-base">
              {t.home.howSubtitle}
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, i) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.title}
                  className="rounded-2xl border border-border bg-background p-6"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="text-xs font-bold text-muted-foreground">
                      0{i + 1}
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-bold text-foreground">
                    {step.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    {step.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Extra Section 2: Why Buy Through KrishiHaat */}
      <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6">
        <div className="text-center">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {t.home.whyTitle}
          </h2>
          <p className="mt-1.5 text-sm text-muted-foreground sm:text-base">
            {t.home.whySubtitle}
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          {trustPoints.map((point) => {
            const Icon = point.icon;
            return (
              <div
                key={point.title}
                className="rounded-2xl border border-border bg-surface p-6 shadow-sm"
              >
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-secondary/15 text-secondary">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 text-lg font-bold text-foreground">{point.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {point.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}
