import { z } from "zod";

const objectIdValidation = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid ID format");

export const createBannerValidationSchema = z.object({
  imageUrl: z.string().trim().url("Invalid image URL"),
  category: z.string().trim().min(1, "Category is required"),
  placement: z.string().trim().min(1, "Placement is required"),
  active: z.boolean().optional(),
});

export const updateBannerValidationSchema = z.object({
  id: objectIdValidation,
  imageUrl: z.string().trim().url("Invalid image URL").optional(),
  category: z.string().trim().min(1, "Category is required").optional(),
  placement: z.string().trim().min(1, "Placement is required").optional(),
  active: z.boolean().optional(),
});

export const bannerListQueryValidationSchema = z.object({
  active: z.enum(["true", "false"]).optional(),
  category: z.string().optional(),
  placement: z.string().optional(),
});
