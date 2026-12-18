"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { XCircle } from "lucide-react";
import { PublicShell } from "@/components/layout/public-shell";
import { RoleGuard } from "@/components/auth/role-guard";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/language-context";

function PaymentFailContent() {
  const searchParams = useSearchParams();
  const { t } = useLanguage();
  const batchId = searchParams.get("batchId");

  return (
    <section className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-4 py-16">
      <div className="w-full rounded-2xl border border-border bg-surface p-8 text-center shadow-sm">
        <XCircle className="mx-auto h-12 w-12 text-destructive" />
        <h1 className="mt-4 text-2xl font-extrabold">{t.payment.failTitle}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{t.payment.failSubtitle}</p>
        <Link href={batchId ? `/batches/${batchId}` : "/batches"} className="mt-6 block">
          <Button className="w-full">
            {batchId ? t.payment.backToBatchBtn : t.payment.browseBatchesBtn}
          </Button>
        </Link>
      </div>
    </section>
  );
}

export default function PaymentFailPage() {
  return (
    <PublicShell>
      <RoleGuard allowedRoles={["user"]}>
        <React.Suspense fallback={null}>
          <PaymentFailContent />
        </React.Suspense>
      </RoleGuard>
    </PublicShell>
  );
}
