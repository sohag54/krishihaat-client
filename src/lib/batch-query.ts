export interface BatchFilterParams {
  search?: string;
  category?: string;
  district?: string;
  sort?: string;
  page?: number;
  limit?: number;
}

/**
 * Builds a clean URL query string for /batches and GET /api/batches.
 * Omitting default/empty values keeps URLs readable and deterministic on reload.
 */
export function buildBatchesQueryString(params: BatchFilterParams): string {
  const sp = new URLSearchParams();
  if (params.search?.trim()) sp.set("search", params.search.trim());
  if (params.category?.trim()) sp.set("category", params.category.trim());
  if (params.district?.trim()) sp.set("district", params.district.trim());
  if (params.sort && params.sort !== "latest") sp.set("sort", params.sort);
  if (params.page && params.page > 1) sp.set("page", String(params.page));
  if (params.limit) sp.set("limit", String(params.limit));
  return sp.toString();
}
