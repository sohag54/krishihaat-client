export function validatePreOrderQuantity(
  rawValue: string | number,
  minOrderKg: number,
  availableKg: number
): string | null {
  const num = typeof rawValue === "number" ? rawValue : Number(rawValue);
  if (!Number.isFinite(num) || !Number.isInteger(num)) {
    return "Quantity must be a whole number (kg).";
  }
  if (num < minOrderKg) {
    return `Minimum order is ${minOrderKg} kg.`;
  }
  if (num > availableKg) {
    return `Maximum available quantity is ${availableKg} kg.`;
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
