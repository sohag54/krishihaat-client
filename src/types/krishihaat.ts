export type CropCategory =
  | "Fruit"
  | "Vegetable"
  | "Rice & Grain"
  | "Fish"
  | "Honey & Dairy"
  | "Spice";

export const CROP_CATEGORIES: readonly CropCategory[] = [
  "Fruit",
  "Vegetable",
  "Rice & Grain",
  "Fish",
  "Honey & Dairy",
  "Spice",
] as const;

export interface CropItem {
  _id: string;
  name: string;
  category: CropCategory;
  image: string;
  season: string;
  description: string;
  isActive: boolean;
  createdAt: string;
}

export interface BatchItem {
  _id: string;
  cropId: string;
  cropName: string;
  category: CropCategory;
  title: string;
  description: string;
  image: string;
  district: string;
  harvestDate: string;
  totalKg: number;
  availableKg: number;
  pricePerKg: number;
  minOrderKg: number;
  deliveryCharge: number;
  status: "open" | "dispatched" | "delivered" | "cancelled";
  operatorName: string;
  operatorEmail: string;
  farmName: string;
  createdAt: string;
  farmRating?: number | null;
  reviewCount?: number;
}

export interface BatchReview {
  buyerName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface BatchesResponse {
  success: boolean;
  batches: BatchItem[];
  total: number;
  page: number;
  totalPages: number;
}

export interface BatchDetailResponse {
  success: boolean;
  batch: BatchItem;
  farmRating: number | null;
  reviewCount: number;
  reviews: BatchReview[];
}
