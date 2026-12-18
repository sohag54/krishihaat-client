import test from "node:test";
import assert from "node:assert/strict";
import { buildBatchesQueryString } from "../src/lib/batch-query.ts";
import { TRANSLATIONS } from "../src/constants/translations.ts";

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

test("EN and BN translation dictionaries have identical keys and non-empty strings", () => {
  const enSections = Object.keys(TRANSLATIONS.en).sort();
  const bnSections = Object.keys(TRANSLATIONS.bn).sort();
  assert.deepEqual(enSections, bnSections);

  for (const section of enSections) {
    const enObj = TRANSLATIONS.en[section as keyof typeof TRANSLATIONS.en] as Record<string, string>;
    const bnObj = TRANSLATIONS.bn[section as keyof typeof TRANSLATIONS.bn] as Record<string, string>;
    assert.deepEqual(Object.keys(enObj).sort(), Object.keys(bnObj).sort());
    for (const key of Object.keys(enObj)) {
      assert.ok(enObj[key].trim().length > 0, `Empty EN translation: ${section}.${key}`);
      assert.ok(bnObj[key].trim().length > 0, `Empty BN translation: ${section}.${key}`);
    }
  }
});
