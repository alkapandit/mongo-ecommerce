import { z } from "zod";

const objectIdValidation = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid ID format");

const orderStatusValidation = z.enum([
  "PENDING_PAYMENT",
  "PAID",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
  "REFUNDED",
]);

export const placeOrderValidationSchema = z.object({
  addressId: objectIdValidation,
  idempotencyKey: z.string().min(8).max(128).optional(),
});

export const orderListQueryValidationSchema = z.object({
  page: z.string().regex(/^\d+$/).optional(),
  limit: z.string().regex(/^\d+$/).optional(),
  status: orderStatusValidation.optional(),
});

export const updateOrderStatusValidationSchema = z.object({
  status: orderStatusValidation,
});

export const cancelOrderValidationSchema = z.object({
  reason: z.string().max(500).optional(),
});
