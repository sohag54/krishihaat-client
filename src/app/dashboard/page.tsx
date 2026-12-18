"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useSession } from "@/lib/auth-client";
import { getDashboardPathForRole } from "@/lib/validation";

export default function DashboardRedirectPage() {
  const router = useRouter();
  const { data: session, isPending } = useSession();

  React.useEffect(() => {
    if (isPending) return;
    if (!session?.user) {
      router.replace("/login?callbackUrl=/dashboard");
      return;
    }
    const role = (session.user as { role?: string }).role;
    router.replace(getDashboardPathForRole(role));
  }, [isPending, session, router]);

  return (
    <main className="flex flex-1 items-center justify-center p-12">
      <Loader2 className="h-6 w-6 animate-spin text-primary" />
    </main>
  );
}
