export type DiscountType = "PERCENTAGE" | "FLAT";

export interface CreateDiscountInput {
  code: string;
  description?: string;
  type: DiscountType;
  value: number;
  minOrderValue?: number;
  maxDiscountAmount?: number;
  validFrom: string; // ISO date string
  validUntil: string; // ISO date string
  usageLimit?: number;
  usageLimitPerUser?: number;
  applicableCategoryIds?: string[];
  isActive?: boolean;
}

export interface UpdateDiscountInput {
  id: string;
  description?: string;
  type?: DiscountType;
  value?: number;
  minOrderValue?: number;
  maxDiscountAmount?: number;
  validFrom?: string;
  validUntil?: string;
  usageLimit?: number;
  usageLimitPerUser?: number;
  applicableCategoryIds?: string[];
  isActive?: boolean;
}

export interface DiscountListQueryInput {
  page?: string;
  limit?: string;
  isActive?: "true" | "false";
  search?: string; // matches against code
}

export interface ApplyDiscountInput {
  code: string;
}
