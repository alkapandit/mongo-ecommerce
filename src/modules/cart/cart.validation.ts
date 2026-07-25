import { z } from "zod";

export const AddCartItemInputValidations = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().positive().max(50, "Quantity too large"), // cap to something sane for your store
  variantOptionId: z.string().min(1).optional(),
});

export const updateCartItemSchema = z.object({
  quantity: z.number().int().min(0),
  variantOptionId: z.string().min(1).nullable().optional(),
});
