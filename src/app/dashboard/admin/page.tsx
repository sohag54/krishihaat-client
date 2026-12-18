"use client";

import { RoleGuard, SignOutButton } from "@/components/auth/role-guard";

export default function AdminDashboardPlaceholder() {
  return (
    <RoleGuard allowedRoles={["admin"]}>
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-4 p-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Admin Dashboard</h1>
          <SignOutButton />
        </div>
        <p className="text-sm text-muted-foreground">
          Protected Admin route verified (Phase 1). Full dashboard features begin in Phase 4.
        </p>
      </main>
    </RoleGuard>
  );
}
