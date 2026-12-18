import test from "node:test";
import assert from "node:assert/strict";
import { computeLiveTotal, validatePreOrderQuantity } from "../src/lib/order-validation.ts";

test("validatePreOrderQuantity enforces whole integers, minOrderKg, and availableKg", () => {
  assert.equal(validatePreOrderQuantity("2.5", 5, 20), "INVALID_INTEGER");
  assert.equal(validatePreOrderQuantity("0", 5, 20), "MIN_ORDER");
  assert.equal(validatePreOrderQuantity("4", 5, 20), "MIN_ORDER");
  assert.equal(validatePreOrderQuantity("21", 5, 20), "MAX_STOCK");
  assert.equal(validatePreOrderQuantity("5", 5, 20), null);
  assert.equal(validatePreOrderQuantity("20", 5, 20), null);
});

test("computeLiveTotal calculates kg * pricePerKg + deliveryCharge accurately", () => {
  assert.equal(computeLiveTotal(10, 120, 80), 1280);
  assert.equal(computeLiveTotal(0, 120, 80), 80);
});
