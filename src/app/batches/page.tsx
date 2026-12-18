"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, Sprout, ChevronLeft, ChevronRight } from "lucide-react";
import { PublicShell } from "@/components/layout/public-shell";
import { BatchCard } from "@/components/batches/batch-card";
import { Button } from "@/components/ui/button";
import { BANGLADESH_DISTRICTS } from "@/constants/districts";
import { CROP_CATEGORIES, type BatchItem, type BatchesResponse } from "@/types/krishihaat";
import { buildBatchesQueryString } from "@/lib/batch-query";
import { useLanguage } from "@/contexts/language-context";

const PAGE_SIZE = 9;

function BatchesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t } = useLanguage();

  const urlSearch = searchParams.get("search") || "";
  const urlCategory = searchParams.get("category") || "";
  const urlDistrict = searchParams.get("district") || "";
  const urlSort = searchParams.get("sort") || "latest";
  const urlPage = Math.max(1, Number(searchParams.get("page")) || 1);

  const [searchInput, setSearchInput] = React.useState(urlSearch);
  const [batches, setBatches] = React.useState<BatchItem[]>([]);
  const [total, setTotal] = React.useState(0);
  const [totalPages, setTotalPages] = React.useState(1);
  const [loadedQs, setLoadedQs] = React.useState<string | null>(null);

  const qs = React.useMemo(
    () =>
      buildBatchesQueryString({
        search: urlSearch,
        category: urlCategory,
        district: urlDistrict,
        sort: urlSort,
        page: urlPage,
        limit: PAGE_SIZE,
      }),
    [urlSearch, urlCategory, urlDistrict, urlSort, urlPage]
  );

  const loading = loadedQs !== qs;

  React.useEffect(() => {
    const baseUrl =
      process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:5000/api";
    let active = true;

    fetch(`${baseUrl.replace(/\/$/, "")}/batches?${qs}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: BatchesResponse | null) => {
        if (active && data) {
          setBatches(data.batches || []);
          setTotal(data.total || 0);
          setTotalPages(data.totalPages || 1);
        }
      })
      .catch(() => {
        if (active) {
          setBatches([]);
          setTotal(0);
          setTotalPages(1);
        }
      })
      .finally(() => {
        if (active) setLoadedQs(qs);
      });

    return () => {
      active = false;
    };
  }, [qs]);

  function updateFilters(next: {
    search?: string;
    category?: string;
    district?: string;
    sort?: string;
    page?: number;
  }) {
    const qs = buildBatchesQueryString({
      search: next.search !== undefined ? next.search : urlSearch,
      category: next.category !== undefined ? next.category : urlCategory,
      district: next.district !== undefined ? next.district : urlDistrict,
      sort: next.sort !== undefined ? next.sort : urlSort,
      page: next.page !== undefined ? next.page : 1, // Reset to page 1 when filters change
    });
    router.push(qs ? `/batches?${qs}` : "/batches");
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    updateFilters({ search: searchInput, page: 1 });
  }

  function handleReset() {
    setSearchInput("");
    router.push("/batches");
  }

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">{t.batches.title}</h1>
        <p className="mt-1.5 text-sm text-muted-foreground sm:text-base">
          {t.batches.subtitle}
        </p>
      </div>

      {/* Challenge 1: Server-side Search, Filter & Sort Controls */}
      <div className="mt-6 grid grid-cols-1 gap-3 rounded-2xl border border-border bg-surface p-4 sm:grid-cols-2 lg:grid-cols-5">
        <form onSubmit={handleSearchSubmit} className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder={t.batches.searchPlaceholder}
            className="h-10 w-full rounded-lg border border-border bg-background pl-9 pr-20 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
          <Button
            type="submit"
            size="sm"
            className="absolute right-1 top-1/2 h-8 -translate-y-1/2"
          >
            {t.batches.searchBtn}
          </Button>
        </form>

        <select
          value={urlCategory}
          onChange={(e) => updateFilters({ category: e.target.value, page: 1 })}
          aria-label="Filter by category"
          className="h-10 rounded-lg border border-border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="">{t.batches.allCategories}</option>
          {CROP_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <select
          value={urlDistrict}
          onChange={(e) => updateFilters({ district: e.target.value, page: 1 })}
          aria-label="Filter by district"
          className="h-10 rounded-lg border border-border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="">{t.batches.allDistricts}</option>
          {BANGLADESH_DISTRICTS.map((dist) => (
            <option key={dist} value={dist}>
              {dist}
            </option>
          ))}
        </select>

        <select
          value={urlSort}
          onChange={(e) => updateFilters({ sort: e.target.value, page: 1 })}
          aria-label="Sort batches"
          className="h-10 rounded-lg border border-border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="latest">{t.batches.sortLatest}</option>
          <option value="price-asc">{t.batches.sortPriceAsc}</option>
          <option value="price-desc">{t.batches.sortPriceDesc}</option>
          <option value="harvest-asc">{t.batches.sortHarvestAsc}</option>
        </select>
      </div>

      {/* Results Count */}
      {!loading && (
        <p className="mt-4 text-xs font-medium text-muted-foreground">
          {t.batches.showingPrefix} {batches.length} {t.batches.ofText} {total}{" "}
          {t.batches.openBatchesText} ({t.batches.pageText} {urlPage} {t.batches.ofText}{" "}
          {totalPages})
        </p>
      )}

      {/* Grid (3 desktop, 2 tablet, 1 mobile) */}
      {loading ? (
        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 9 }).map((_, idx) => (
            <div
              key={idx}
              className="h-96 animate-pulse rounded-2xl border border-border bg-surface"
            />
          ))}
        </div>
      ) : batches.length > 0 ? (
        <>
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {batches.map((batch, idx) => (
              <BatchCard key={batch._id} batch={batch} index={idx} />
            ))}
          </div>

          {/* Challenge 3: Server-Side Pagination */}
          {totalPages > 1 && (
            <div className="mt-10 flex flex-wrap items-center justify-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={urlPage <= 1}
                onClick={() => updateFilters({ page: urlPage - 1 })}
              >
                <ChevronLeft className="h-4 w-4" />
                {t.batches.previous}
              </Button>

              {Array.from({ length: totalPages }).map((_, i) => {
                const pageNum = i + 1;
                return (
                  <Button
                    key={pageNum}
                    size="sm"
                    variant={pageNum === urlPage ? "default" : "outline"}
                    onClick={() => updateFilters({ page: pageNum })}
                  >
                    {pageNum}
                  </Button>
                );
              })}

              <Button
                variant="outline"
                size="sm"
                disabled={urlPage >= totalPages}
                onClick={() => updateFilters({ page: urlPage + 1 })}
              >
                {t.batches.next}
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}
        </>
      ) : (
        <div className="mt-8 rounded-2xl border border-dashed border-border bg-surface p-12 text-center">
          <Sprout className="mx-auto h-10 w-10 text-muted-foreground" />
          <h2 className="mt-3 text-lg font-bold">{t.batches.emptyTitle}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{t.batches.emptyDesc}</p>
          <Button variant="outline" className="mt-5" onClick={handleReset}>
            {t.batches.resetFilters}
          </Button>
        </div>
      )}
    </section>
  );
}

export default function BatchesPage() {
  return (
    <PublicShell>
      <React.Suspense
        fallback={
          <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">
            <div className="h-10 w-64 animate-pulse rounded-lg bg-accent" />
          </div>
        }
      >
        <BatchesContent />
      </React.Suspense>
    </PublicShell>
  );
}
