import { z } from "zod";

const objectIdValidation = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid ID format");

const discountTypeValidation = z.enum(["PERCENTAGE", "FLAT"]);

export const createDiscountValidationSchema = z
  .object({
    code: z.string().trim().min(3).max(30).toUpperCase(),
    description: z.string().trim().max(255).optional(),
    type: discountTypeValidation,
    value: z.number().positive("Value must be > 0"),
    minOrderValue: z.number().min(0).optional(),
    maxDiscountAmount: z.number().positive().optional(),
    validFrom: z.string().datetime({ message: "validFrom must be an ISO date" }),
    validUntil: z
      .string()
      .datetime({ message: "validUntil must be an ISO date" }),
    usageLimit: z.number().int().positive().optional(),
    usageLimitPerUser: z.number().int().positive().optional(),
    applicableCategoryIds: z.array(objectIdValidation).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => new Date(data.validUntil) > new Date(data.validFrom), {
    message: "validUntil must be after validFrom",
    path: ["validUntil"],
  })
  .refine((data) => data.type !== "PERCENTAGE" || data.value <= 100, {
    message: "A PERCENTAGE discount cannot exceed 100",
    path: ["value"],
  });

export const updateDiscountValidationSchema = z.object({
  id: objectIdValidation,
  description: z.string().trim().max(255).optional(),
  type: discountTypeValidation.optional(),
  value: z.number().positive().optional(),
  minOrderValue: z.number().min(0).optional(),
  maxDiscountAmount: z.number().positive().optional(),
  validFrom: z.string().datetime().optional(),
  validUntil: z.string().datetime().optional(),
  usageLimit: z.number().int().positive().optional(),
  usageLimitPerUser: z.number().int().positive().optional(),
  applicableCategoryIds: z.array(objectIdValidation).optional(),
  isActive: z.boolean().optional(),
});

export const discountListQueryValidationSchema = z.object({
  page: z.string().regex(/^\d+$/).optional(),
  limit: z.string().regex(/^\d+$/).optional(),
  isActive: z.enum(["true", "false"]).optional(),
  search: z.string().optional(),
});

export const applyDiscountValidationSchema = z.object({
  code: z.string().trim().min(1, "Coupon code is required").toUpperCase(),
});
