"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  Menu,
  X,
  Sun,
  Moon,
  Languages,
  LayoutDashboard,
  LogOut,
  ChevronDown,
  User as UserIcon,
} from "lucide-react";
import { toast } from "sonner";
import { BrandLogo } from "./brand-logo";
import { Button } from "@/components/ui/button";
import { signOut, useSession } from "@/lib/auth-client";
import { clearCachedJwt } from "@/lib/api-client";
import { getDashboardPathForRole } from "@/lib/validation";
import { useLanguage } from "@/contexts/language-context";

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const { lang, toggleLang, t } = useLanguage();
  const { data: session, isPending } = useSession();

  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [dropdownOpen, setDropdownOpen] = React.useState(false);
  const mounted = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  const user = session?.user as
    | { name?: string; image?: string | null; role?: string }
    | undefined;
  const roleLabel =
    user?.role === "admin"
      ? t.nav.roleAdmin
      : user?.role === "operator"
        ? t.nav.roleOperator
        : t.nav.roleUser;

  const navItems = [
    { href: "/", label: t.nav.home },
    { href: "/batches", label: t.nav.batches },
    { href: "/ai", label: t.nav.ai },
    { href: "/about", label: t.nav.about },
  ];

  async function handleLogout() {
    setDropdownOpen(false);
    setMobileOpen(false);
    clearCachedJwt();
    await signOut();
    toast.success(t.nav.logoutSuccess);
    router.push("/login");
  }

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-surface/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <BrandLogo />

        {/* Desktop Links */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
          {navItems.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="hidden items-center gap-2 md:flex">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={toggleLang}
            aria-label="Toggle language"
            className="gap-1.5 text-xs font-semibold"
          >
            <Languages className="h-4 w-4" />
            {lang === "en" ? "BN" : "EN"}
          </Button>

          {mounted && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              aria-label="Toggle color theme"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
          )}

          {!isPending && user ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setDropdownOpen((v) => !v)}
                className="flex items-center gap-2 rounded-full border border-border bg-background py-1 pl-1.5 pr-3 text-sm font-medium hover:bg-accent"
              >
                {user.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={user.image}
                    alt={user.name || "User"}
                    className="h-7 w-7 rounded-full object-cover"
                  />
                ) : (
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/15 text-primary">
                    <UserIcon className="h-4 w-4" />
                  </span>
                )}
                <span className="max-w-[110px] truncate">
                  {user.name || t.nav.accountFallback}
                </span>
                <ChevronDown className="h-4 w-4 text-muted-foreground" />
              </button>

              {dropdownOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-xl border border-border bg-surface p-2 shadow-lg">
                  <div className="border-b border-border px-3 py-2">
                    <p className="truncate text-sm font-semibold">{user.name}</p>
                    <span className="mt-1 inline-block rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                      {roleLabel}
                    </span>
                  </div>
                  <Link
                    href={getDashboardPathForRole(user.role)}
                    onClick={() => setDropdownOpen(false)}
                    className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-accent"
                  >
                    <LayoutDashboard className="h-4 w-4" />
                    {t.nav.dashboard}
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-destructive hover:bg-accent"
                  >
                    <LogOut className="h-4 w-4" />
                    {t.nav.logout}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link href="/login">
                <Button variant="ghost" size="sm">
                  {t.nav.login}
                </Button>
              </Link>
              <Link href="/register">
                <Button size="sm">{t.nav.register}</Button>
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Hamburger */}
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border md:hidden"
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-border bg-surface px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-1">
            {navItems.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`rounded-lg px-3 py-2 text-sm font-medium ${
                    active ? "bg-primary/10 text-primary" : "text-foreground"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-4 flex items-center gap-2 border-t border-border pt-4">
            <Button type="button" variant="outline" size="sm" onClick={toggleLang}>
              <Languages className="h-4 w-4" />
              {lang === "en" ? "বাংলা" : "English"}
            </Button>
            {mounted && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              >
                {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </Button>
            )}
          </div>

          <div className="mt-3 flex flex-col gap-2">
            {user ? (
              <>
                <Link
                  href={getDashboardPathForRole(user.role)}
                  onClick={() => setMobileOpen(false)}
                >
                  <Button className="w-full" variant="outline">
                    <LayoutDashboard className="h-4 w-4" />
                    {t.nav.dashboard} ({roleLabel})
                  </Button>
                </Link>
                <Button className="w-full" variant="destructive" onClick={handleLogout}>
                  <LogOut className="h-4 w-4" />
                  {t.nav.logout}
                </Button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link href="/login" onClick={() => setMobileOpen(false)}>
                  <Button variant="outline" className="w-full">
                    {t.nav.login}
                  </Button>
                </Link>
                <Link href="/register" onClick={() => setMobileOpen(false)}>
                  <Button className="w-full">{t.nav.register}</Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
