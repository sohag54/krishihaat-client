export interface BuyerOrderLike {
  quantityKg: number;
  totalAmount: number;
  status: string;
  paymentStatus: string;
}

export function computeBuyerOrderStats(orders: BuyerOrderLike[]) {
  const totalOrders = orders.length;
  const activeOrders = orders.filter((o) =>
    ["confirmed", "dispatched"].includes(o.status)
  ).length;
  const totalKg = orders
    .filter((o) => o.paymentStatus === "paid")
    .reduce((sum, o) => sum + o.quantityKg, 0);
  const totalSpent = orders
    .filter((o) => o.paymentStatus === "paid")
    .reduce((sum, o) => sum + o.totalAmount, 0);

  return { totalOrders, activeOrders, totalKg, totalSpent };
}

export function validateBatchFormNumbers(params: {
  totalKg: number;
  pricePerKg: number;
  minOrderKg: number;
  deliveryCharge: number;
}): string | null {
  const { totalKg, pricePerKg, minOrderKg, deliveryCharge } = params;
  if (!Number.isFinite(totalKg) || totalKg <= 0) {
    return "Total Kg must be greater than 0.";
  }
  if (!Number.isFinite(pricePerKg) || pricePerKg <= 0) {
    return "Price per Kg must be greater than 0.";
  }
  if (!Number.isInteger(minOrderKg) || minOrderKg < 1) {
    return "Minimum Order must be a whole number of at least 1 kg.";
  }
  if (minOrderKg > totalKg) {
    return "Minimum Order cannot exceed Total Kg.";
  }
  if (!Number.isFinite(deliveryCharge) || deliveryCharge < 0) {
    return "Delivery Charge cannot be negative.";
  }
  return null;
}
