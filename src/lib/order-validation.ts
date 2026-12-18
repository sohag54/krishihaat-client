export type QuantityErrorCode = "INVALID_INTEGER" | "MIN_ORDER" | "MAX_STOCK";

export function validatePreOrderQuantity(
  rawValue: string | number,
  minOrderKg: number,
  availableKg: number
): QuantityErrorCode | null {
  const num = typeof rawValue === "number" ? rawValue : Number(rawValue);
  if (!Number.isFinite(num) || !Number.isInteger(num)) {
    return "INVALID_INTEGER";
  }
  if (num < minOrderKg) {
    return "MIN_ORDER";
  }
  if (num > availableKg) {
    return "MAX_STOCK";
  }
  return null;
}

export function computeLiveTotal(
  quantityKg: number,
  pricePerKg: number,
  deliveryCharge: number
): number {
  if (!Number.isFinite(quantityKg) || quantityKg <= 0) {
    return deliveryCharge;
  }
  return quantityKg * pricePerKg + deliveryCharge;
}
