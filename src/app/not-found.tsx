"use client";

import Link from "next/link";
import { PublicShell } from "@/components/layout/public-shell";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/language-context";

export default function NotFoundPage() {
  const { t } = useLanguage();

  return (
    <PublicShell>
      <main className="flex flex-1 flex-col items-center justify-center px-4 py-16 text-center">
        <svg
          viewBox="0 0 220 140"
          className="h-36 w-56 text-primary"
          fill="none"
          aria-hidden="true"
        >
          <ellipse cx="110" cy="122" rx="90" ry="12" className="fill-primary/15" />
          <path
            d="M45 115C65 92 95 85 115 88C140 92 165 100 180 115"
            className="stroke-primary"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M110 88V42"
            className="stroke-primary"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <path
            d="M110 58C92 56 80 44 82 30C98 30 109 42 110 58Z"
            className="fill-primary/25 stroke-primary"
            strokeWidth="2.5"
          />
          <path
            d="M110 48C128 46 140 34 138 20C122 20 111 32 110 48Z"
            className="fill-secondary/30 stroke-secondary"
            strokeWidth="2.5"
          />
        </svg>

        <p className="mt-4 text-sm font-bold uppercase tracking-widest text-primary">
          {t.notFound.eyebrow}
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight">
          {t.notFound.title}
        </h1>
        <p className="mt-2 max-w-md text-sm text-muted-foreground">
          {t.notFound.desc}
        </p>
        <Link href="/" className="mt-6">
          <Button>{t.notFound.backHome}</Button>
        </Link>
      </main>
    </PublicShell>
  );
}
