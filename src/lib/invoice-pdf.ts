import { jsPDF } from "jspdf";

export interface InvoiceOrderInput {
  _id?: string;
  tranId: string;
  batchTitle: string;
  cropName?: string;
  farmName?: string;
  harvestDate?: string;
  buyerName?: string;
  buyerEmail?: string;
  buyerPhone?: string;
  deliveryAddress?: string;
  deliveryDistrict?: string;
  quantityKg: number;
  pricePerKg?: number;
  deliveryCharge?: number;
  totalAmount: number;
  status: string;
  paymentStatus: string;
  createdAt?: string;
}

const INVOICE_ALLOWED_ORDER_STATUSES = new Set([
  "confirmed",
  "dispatched",
  "delivered",
]);

export function canDownloadInvoice(
  order: Pick<InvoiceOrderInput, "status" | "paymentStatus"> | null | undefined
): boolean {
  if (!order) return false;
  return (
    order.paymentStatus === "paid" &&
    INVOICE_ALLOWED_ORDER_STATUSES.has(order.status)
  );
}

export function buildInvoiceLines(order: InvoiceOrderInput) {
  const unitPrice =
    typeof order.pricePerKg === "number" && Number.isFinite(order.pricePerKg)
      ? order.pricePerKg
      : null;
  const delivery =
    typeof order.deliveryCharge === "number" && Number.isFinite(order.deliveryCharge)
      ? order.deliveryCharge
      : null;
  const subtotal = unitPrice !== null ? unitPrice * order.quantityKg : null;

  return {
    invoiceDate: order.createdAt
      ? new Date(order.createdAt).toLocaleDateString("en-GB")
      : new Date().toLocaleDateString("en-GB"),
    harvestDate: order.harvestDate
      ? new Date(order.harvestDate).toLocaleDateString("en-GB")
      : "Scheduled",
    subtotal,
    delivery,
    unitPrice,
  };
}

export function downloadOrderInvoicePdf(order: InvoiceOrderInput) {
  if (!canDownloadInvoice(order)) {
    throw new Error("Invoice is only available for paid orders.");
  }

  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const { invoiceDate, harvestDate, subtotal, delivery, unitPrice } =
    buildInvoiceLines(order);

  // Header
  doc.setFillColor(21, 128, 61);
  doc.rect(0, 0, 595, 84, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.text("KrishiHaat", 40, 40);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text("Farm-to-Home Harvest Pre-Order Invoice", 40, 58);

  doc.setFontSize(10);
  doc.text(`Transaction ID: ${order.tranId}`, 555, 38, { align: "right" });
  doc.text(`Date: ${invoiceDate}`, 555, 56, { align: "right" });

  // Reset text color
  doc.setTextColor(20, 24, 21);
  let y = 120;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("Order & Delivery Details", 40, y);
  y += 20;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  const details = [
    ["Batch", order.batchTitle],
    ["Crop", order.cropName || "Seasonal Harvest"],
    ["Farm / Cooperative", order.farmName || "Verified Farm Group"],
    ["Expected Harvest", harvestDate],
    ["Order Status", `${order.status.toUpperCase()} (${order.paymentStatus.toUpperCase()})`],
  ];
  if (order.buyerName) details.push(["Buyer", order.buyerName]);
  if (order.buyerEmail) details.push(["Email", order.buyerEmail]);
  if (order.buyerPhone) details.push(["Phone", order.buyerPhone]);
  if (order.deliveryAddress || order.deliveryDistrict) {
    details.push([
      "Delivery Address",
      [order.deliveryAddress, order.deliveryDistrict].filter(Boolean).join(", "),
    ]);
  }

  for (const [label, value] of details) {
    doc.setFont("helvetica", "bold");
    doc.text(`${label}:`, 40, y);
    doc.setFont("helvetica", "normal");
    doc.text(String(value), 165, y);
    y += 18;
  }

  // Summary box
  y += 16;
  doc.setDrawColor(210, 220, 212);
  doc.setFillColor(247, 250, 247);
  doc.roundedRect(40, y, 515, 118, 8, 8, "FD");

  let boxY = y + 26;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("Payment Breakdown (BDT)", 56, boxY);
  boxY += 22;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(`Quantity Ordered: ${order.quantityKg} kg`, 56, boxY);
  if (unitPrice !== null && subtotal !== null) {
    doc.text(`BDT ${unitPrice}/kg = BDT ${subtotal}`, 539, boxY, { align: "right" });
  }
  boxY += 18;

  if (delivery !== null) {
    doc.text("Delivery Charge:", 56, boxY);
    doc.text(`BDT ${delivery}`, 539, boxY, { align: "right" });
    boxY += 20;
  } else {
    boxY += 8;
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(21, 128, 61);
  doc.text("Total Paid:", 56, boxY);
  doc.text(`BDT ${order.totalAmount}`, 539, boxY, { align: "right" });

  doc.setTextColor(110, 118, 112);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(
    "Thank you for supporting Bangladeshi farmers through KrishiHaat.",
    297.5,
    780,
    { align: "center" }
  );

  doc.save(`KrishiHaat-Invoice-${order.tranId}.pdf`);
}
