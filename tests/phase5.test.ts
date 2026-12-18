import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  buildInvoiceLines,
  canDownloadInvoice,
  downloadOrderInvoicePdf,
} from "../src/lib/invoice-pdf.ts";
import { TRANSLATIONS } from "../src/constants/translations.ts";

test("Phase 5 /ai Harvest Assistant route exists", () => {
  const aiPage = path.resolve(import.meta.dirname, "..", "src", "app", "ai", "page.tsx");
  assert.equal(fs.existsSync(aiPage), true);
});

test("canDownloadInvoice & downloadOrderInvoicePdf reject unpaid, failed, cancelled, and refund_pending orders", () => {
  const nonPaidCases = [
    { status: "pending", paymentStatus: "unpaid" },
    { status: "pending", paymentStatus: "paid" },
    { status: "failed", paymentStatus: "unpaid" },
    { status: "cancelled", paymentStatus: "refund_pending" },
    { status: "refund_pending", paymentStatus: "paid" },
    { status: "cancelled", paymentStatus: "paid" },
    { status: "failed", paymentStatus: "paid" },
  ];

  for (const c of nonPaidCases) {
    assert.equal(canDownloadInvoice(c), false);
    assert.throws(
      () =>
        downloadOrderInvoicePdf({
          tranId: "KH-TEST",
          batchTitle: "Test Batch",
          quantityKg: 5,
          totalAmount: 500,
          ...c,
        }),
      /paid orders/i
    );
  }

  assert.equal(canDownloadInvoice({ status: "confirmed", paymentStatus: "paid" }), true);
  assert.equal(canDownloadInvoice({ status: "dispatched", paymentStatus: "paid" }), true);
  assert.equal(canDownloadInvoice({ status: "delivered", paymentStatus: "paid" }), true);
});

test("buildInvoiceLines calculates subtotal and handles missing optional fields safely", () => {
  const full = buildInvoiceLines({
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

  assert.equal(full.unitPrice, 120);
  assert.equal(full.subtotal, 1200);
  assert.equal(full.delivery, 80);

  const minimal = buildInvoiceLines({
    tranId: "KH-INV-2",
    batchTitle: "Lychee",
    quantityKg: 5,
    totalAmount: 700,
    status: "confirmed",
    paymentStatus: "paid",
  });

  assert.equal(minimal.unitPrice, null);
  assert.equal(minimal.subtotal, null);
  assert.equal(minimal.delivery, null);
  assert.equal(minimal.harvestDate, "Scheduled");
});

test("Phase 5 AI and Invoice translations exist in both EN and BN", () => {
  assert.ok(TRANSLATIONS.en.ai.title.length > 0);
  assert.ok(TRANSLATIONS.bn.ai.title.length > 0);
  assert.ok(TRANSLATIONS.en.payment.downloadInvoice.length > 0);
  assert.ok(TRANSLATIONS.bn.payment.downloadInvoice.length > 0);
});
