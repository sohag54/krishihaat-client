import Link from "next/link";
import { ShieldCheck, Sprout, Truck, Users } from "lucide-react";
import { PublicShell } from "@/components/layout/public-shell";
import { Button } from "@/components/ui/button";

export default function AboutPage() {
  const pillars = [
    {
      icon: Users,
      title: "Direct Farmer Empowerment",
      body: "Farmer cooperatives and agro-entrepreneurs know exact demand before harvest and receive upfront online pre-order commitments.",
    },
    {
      icon: ShieldCheck,
      title: "Admin-Verified Batches",
      body: "Only Admin-verified operators can publish batches from active master crops, ensuring authentic district origin and transparent pricing.",
    },
    {
      icon: Truck,
      title: "Tracked Farm-to-Home Fulfilment",
      body: "Operators move batches from Open to Dispatched and Delivered, updating every confirmed buyer order automatically.",
    },
  ];

  return (
    <PublicShell>
      <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6">
        <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3.5 py-1 text-xs font-semibold text-primary">
          <Sprout className="h-3.5 w-3.5" />
          About KrishiHaat
        </div>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
          Connecting Bangladeshi Farmers Directly With City Buyers
        </h1>
        <p className="mt-4 text-base leading-relaxed text-muted-foreground">
          Across Bangladesh, seasonal produce such as Rajshahi Himsagar mangoes, Dinajpur
          lychees, aromatic Chinigura rice, Sundarbans honey, and fresh river fish often
          passes through 3 to 4 middlemen before reaching urban households. KrishiHaat
          replaces opaque supply chains with transparent pre-harvest batch reservations.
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
            <Button>Browse Open Batches</Button>
          </Link>
          <Link href="/register">
            <Button variant="outline">Register as Buyer or Operator</Button>
          </Link>
        </div>
      </section>
    </PublicShell>
  );
}
