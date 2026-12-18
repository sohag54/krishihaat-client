import test from "node:test";
import assert from "node:assert/strict";
import { buildBatchesQueryString } from "../src/lib/batch-query.ts";

test("buildBatchesQueryString constructs URL-synced search, filter, sort, and pagination params", () => {
  assert.equal(buildBatchesQueryString({}), "");

  const qs = buildBatchesQueryString({
    search: "  Himsagar Mango ",
    category: "Fruit",
    district: "Rajshahi",
    sort: "price-asc",
    page: 2,
    limit: 9,
  });

  const sp = new URLSearchParams(qs);
  assert.equal(sp.get("search"), "Himsagar Mango");
  assert.equal(sp.get("category"), "Fruit");
  assert.equal(sp.get("district"), "Rajshahi");
  assert.equal(sp.get("sort"), "price-asc");
  assert.equal(sp.get("page"), "2");
  assert.equal(sp.get("limit"), "9");
});
