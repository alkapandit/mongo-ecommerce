import { z } from "zod";

const objectIdValidation = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid ID format");

export const addWishlistItemValidationSchema = z.object({
  productId: objectIdValidation,
});
