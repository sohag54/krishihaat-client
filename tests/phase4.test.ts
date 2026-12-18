import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  computeBuyerOrderStats,
  validateBatchFormNumbers,
} from "../src/lib/dashboard-helpers.ts";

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

test("computeBuyerOrderStats aggregates total, active, paid kg, and paid spend accurately", () => {
  const stats = computeBuyerOrderStats([
    { quantityKg: 10, totalAmount: 1280, status: "confirmed", paymentStatus: "paid" },
    { quantityKg: 5, totalAmount: 680, status: "dispatched", paymentStatus: "paid" },
    { quantityKg: 8, totalAmount: 1040, status: "delivered", paymentStatus: "paid" },
    { quantityKg: 12, totalAmount: 1520, status: "cancelled", paymentStatus: "refund_pending" },
    { quantityKg: 4, totalAmount: 560, status: "failed", paymentStatus: "unpaid" },
  ]);

  assert.deepEqual(stats, {
    totalOrders: 5,
    activeOrders: 2,
    totalKg: 23,
    totalSpent: 3000,
  });
});

test("validateBatchFormNumbers enforces positive numbers, integer minOrderKg, and minOrderKg <= totalKg", () => {
  assert.ok(
    validateBatchFormNumbers({ totalKg: 0, pricePerKg: 100, minOrderKg: 5, deliveryCharge: 50 })
  );
  assert.ok(
    validateBatchFormNumbers({ totalKg: 10, pricePerKg: 100, minOrderKg: 15, deliveryCharge: 50 })
  );
  assert.ok(
    validateBatchFormNumbers({ totalKg: 10, pricePerKg: 100, minOrderKg: 2.5, deliveryCharge: 50 })
  );
  assert.equal(
    validateBatchFormNumbers({ totalKg: 100, pricePerKg: 120, minOrderKg: 5, deliveryCharge: 80 }),
    null
  );
});
