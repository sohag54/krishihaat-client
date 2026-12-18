"use client";

import { AlertTriangle } from "lucide-react";
import { useSession } from "@/lib/auth-client";
import { RoleGuard, SignOutButton } from "@/components/auth/role-guard";

export default function OperatorDashboardPlaceholder() {
  const { data: session } = useSession();
  const isVerified = Boolean((session?.user as { isVerified?: boolean } | undefined)?.isVerified);

  return (
    <RoleGuard allowedRoles={["operator"]}>
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-4 p-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Operator Dashboard</h1>
          <SignOutButton />
        </div>
        {!isVerified && (
          <div className="flex items-center gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <span>
              Your account is waiting for admin verification. You can create batches after you are verified.
            </span>
          </div>
        )}
        <p className="text-sm text-muted-foreground">
          Protected Operator route verified (Phase 1). Full dashboard features begin in Phase 4.
        </p>
      </main>
    </RoleGuard>
  );
}
