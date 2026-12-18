"use client";

import Link from "next/link";
import { ShieldCheck, Sprout, Truck, Users } from "lucide-react";
import { PublicShell } from "@/components/layout/public-shell";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/language-context";

export default function AboutPage() {
  const { t } = useLanguage();

  const pillars = [
    { icon: Users, title: t.about.pillar1Title, body: t.about.pillar1Desc },
    { icon: ShieldCheck, title: t.about.pillar2Title, body: t.about.pillar2Desc },
    { icon: Truck, title: t.about.pillar3Title, body: t.about.pillar3Desc },
  ];

  return (
    <PublicShell>
      <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6">
        <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3.5 py-1 text-xs font-semibold text-primary">
          <Sprout className="h-3.5 w-3.5" />
          {t.about.badge}
        </div>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
          {t.about.title}
        </h1>
        <p className="mt-4 text-base leading-relaxed text-muted-foreground">
          {t.about.intro}
        </p>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          {pillars.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-border bg-surface p-6 shadow-sm"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" />
                </span>
                <h2 className="mt-4 text-lg font-bold">{item.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {item.body}
                </p>
              </div>
            );
          })}
        </div>

        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/batches">
            <Button>{t.about.browseBtn}</Button>
          </Link>
          <Link href="/register">
            <Button variant="outline">{t.about.registerBtn}</Button>
          </Link>
        </div>
      </section>
    </PublicShell>
  );
}
