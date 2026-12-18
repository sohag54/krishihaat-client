import { Sprout } from "lucide-react";

export default function HomePage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
      <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-1.5 text-sm font-medium text-primary">
        <Sprout className="h-4 w-4" />
        <span>KrishiHaat Platform</span>
      </div>
      <h1 className="mt-6 text-3xl font-bold tracking-tight sm:text-4xl">
        Farm-to-Home Harvest Pre-Order Platform
      </h1>
      <p className="mt-3 max-w-xl text-muted-foreground">
        Phase 0 foundation initialized. Ready for Phase 1 authentication, database models, and core modules.
      </p>
    </main>
  );
}
