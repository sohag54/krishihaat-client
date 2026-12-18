"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2, LogOut } from "lucide-react";
import { toast } from "sonner";
import { signOut, useSession } from "@/lib/auth-client";
import { clearCachedJwt } from "@/lib/api-client";
import { getDashboardPathForRole } from "@/lib/validation";
import { Button } from "@/components/ui/button";

interface RoleGuardProps {
  allowedRoles: Array<"user" | "operator" | "admin">;
  children: React.ReactNode;
}

export function RoleGuard({ allowedRoles, children }: RoleGuardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { data: session, isPending } = useSession();

  const userRole = (session?.user as { role?: string } | undefined)?.role;

  React.useEffect(() => {
    if (isPending) return;
    if (!session?.user) {
      router.replace(`/login?callbackUrl=${encodeURIComponent(pathname)}`);
      return;
    }
    if (!userRole || !allowedRoles.includes(userRole as "user" | "operator" | "admin")) {
      router.replace(getDashboardPathForRole(userRole));
    }
  }, [isPending, session, userRole, allowedRoles, pathname, router]);

  if (isPending || !session?.user || !userRole || !allowedRoles.includes(userRole as "user" | "operator" | "admin")) {
    return (
      <div className="flex flex-1 items-center justify-center p-12">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return <>{children}</>;
}

export function SignOutButton() {
  const router = useRouter();

  async function handleLogout() {
    clearCachedJwt();
    await signOut();
    toast.success("Logged out successfully.");
    router.replace("/login");
  }

  return (
    <Button variant="outline" size="sm" onClick={handleLogout}>
      <LogOut className="h-4 w-4" />
      Logout
    </Button>
  );
}
