import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

test("Phase 4 dashboard routes exist for user, operator, admin, and shared profile", () => {
  const root = path.resolve(import.meta.dirname, "..", "src", "app", "dashboard");
  const expectedPages = [
    "profile/page.tsx",
    "user/page.tsx",
    "user/orders/page.tsx",
    "user/payments/page.tsx",
    "operator/page.tsx",
    "operator/add-batch/page.tsx",
    "operator/my-batches/page.tsx",
    "operator/my-batches/[id]/page.tsx",
    "admin/page.tsx",
    "admin/crops/page.tsx",
    "admin/users/page.tsx",
    "admin/batches/page.tsx",
    "admin/transactions/page.tsx",
  ];

  for (const rel of expectedPages) {
    assert.equal(
      fs.existsSync(path.join(root, rel)),
      true,
      `Missing dashboard route: ${rel}`
    );
  }
});
