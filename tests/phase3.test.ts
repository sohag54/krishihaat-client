import test from "node:test";
import assert from "node:assert/strict";
import { computeLiveTotal, validatePreOrderQuantity } from "../src/lib/order-validation.ts";

test("validatePreOrderQuantity enforces whole integers, minOrderKg, and availableKg", () => {
  assert.ok(validatePreOrderQuantity("2.5", 5, 20));
  assert.ok(validatePreOrderQuantity("0", 5, 20));
  assert.ok(validatePreOrderQuantity("4", 5, 20));
  assert.ok(validatePreOrderQuantity("21", 5, 20));
  assert.equal(validatePreOrderQuantity("5", 5, 20), null);
  assert.equal(validatePreOrderQuantity("20", 5, 20), null);
});

test("computeLiveTotal calculates kg * pricePerKg + deliveryCharge accurately", () => {
  assert.equal(computeLiveTotal(10, 120, 80), 1280);
  assert.equal(computeLiveTotal(0, 120, 80), 80);
});
