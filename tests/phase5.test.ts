import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { buildInvoiceLines } from "../src/lib/invoice-pdf.ts";
import { TRANSLATIONS } from "../src/constants/translations.ts";

test("Phase 5 /ai Harvest Assistant route exists", () => {
  const aiPage = path.resolve(import.meta.dirname, "..", "src", "app", "ai", "page.tsx");
  assert.equal(fs.existsSync(aiPage), true);
});

test("buildInvoiceLines calculates subtotal and formats dates safely", () => {
  const lines = buildInvoiceLines({
    tranId: "KH-INV-1",
    batchTitle: "Rajshahi Mango",
    quantityKg: 10,
    pricePerKg: 120,
    deliveryCharge: 80,
    totalAmount: 1280,
    status: "confirmed",
    paymentStatus: "paid",
    harvestDate: "2026-06-15T00:00:00.000Z",
    createdAt: "2026-06-01T00:00:00.000Z",
  });

  assert.equal(lines.unitPrice, 120);
  assert.equal(lines.subtotal, 1200);
  assert.equal(lines.delivery, 80);
  assert.ok(lines.harvestDate.length > 0);
  assert.ok(lines.invoiceDate.length > 0);
});

test("Phase 5 AI and Invoice translations exist in both EN and BN", () => {
  assert.ok(TRANSLATIONS.en.ai.title.length > 0);
  assert.ok(TRANSLATIONS.bn.ai.title.length > 0);
  assert.ok(TRANSLATIONS.en.payment.downloadInvoice.length > 0);
  assert.ok(TRANSLATIONS.bn.payment.downloadInvoice.length > 0);
});
