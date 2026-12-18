"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { Calendar, MapPin, Package, Star, Store } from "lucide-react";
import type { BatchItem } from "@/types/krishihaat";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/language-context";

export function BatchCard({ batch, index = 0 }: { batch: BatchItem; index?: number }) {
  const { t } = useLanguage();
  const isSoldOut = batch.availableKg <= 0;

  return (
    <motion.article
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.3, delay: Math.min(index * 0.05, 0.25) }}
      whileHover={{ y: -3 }}
      className="flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-border bg-surface shadow-sm transition-shadow hover:shadow-md"
    >
      <div>
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-accent">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={batch.image}
            alt={batch.title}
            className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
          />
          <span className="absolute left-3 top-3 rounded-full bg-surface/90 px-2.5 py-1 text-xs font-semibold text-foreground backdrop-blur">
            {batch.cropName}
          </span>
          {isSoldOut && (
            <span className="absolute right-3 top-3 rounded-full bg-red-600 px-2.5 py-1 text-xs font-semibold text-white">
              {t.batches.soldOut}
            </span>
          )}
        </div>

        <div className="p-5">
          <h3 className="line-clamp-2 text-lg font-bold leading-snug text-foreground">
            {batch.title}
          </h3>

          <div className="mt-3 space-y-1.5 text-sm text-muted-foreground">
            <p className="flex items-center gap-2">
              <Store className="h-4 w-4 shrink-0 text-primary" />
              <span className="truncate">{batch.farmName}</span>
              {batch.farmRating && batch.reviewCount ? (
                <span className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-amber-600 dark:text-amber-400">
                  <Star className="h-3.5 w-3.5 fill-current" />
                  {batch.farmRating} ({batch.reviewCount})
                </span>
              ) : null}
            </p>
            <p className="flex items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0 text-primary" />
              <span>{batch.district}</span>
            </p>
            <p className="flex items-center gap-2">
              <Calendar className="h-4 w-4 shrink-0 text-primary" />
              <span>{new Date(batch.harvestDate).toLocaleDateString()}</span>
            </p>
            <p className="flex items-center gap-2">
              <Package className="h-4 w-4 shrink-0 text-primary" />
              <span>
                {isSoldOut
                  ? t.batches.kgLeftZero
                  : `${batch.availableKg} ${t.batches.kgAvailableSuffix}`}
              </span>
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-border px-5 py-4">
        <div>
          <span className="text-xl font-bold text-primary">৳{batch.pricePerKg}</span>
          <span className="text-xs text-muted-foreground"> {t.batches.perKg}</span>
        </div>
        <Link href={`/batches/${batch._id}`}>
          <Button size="sm" variant={isSoldOut ? "outline" : "default"}>
            {t.batches.viewDetails}
          </Button>
        </Link>
      </div>
    </motion.article>
  );
}
