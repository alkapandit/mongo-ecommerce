import { z } from "zod";

export const createCategoryValidationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Category name is required")
    .max(100, "Category name cannot exceed 100 characters"),
});

export const updateCategoryValidationSchema = z.object({
  id: z.string({ error: "Category ID is required" }).min(1),
  name: z
    .string()
    .trim()
    .min(1, "Category name is required")
    .max(100, "Category name cannot exceed 100 characters"),
});
