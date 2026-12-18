import Link from "next/link";
import { Sprout } from "lucide-react";

export function BrandLogo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2.5">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
        <Sprout className="h-5 w-5" />
      </span>
      <span className="text-xl font-bold tracking-tight text-foreground">
        Krishi<span className="text-primary">Haat</span>
      </span>
    </Link>
  );
}
