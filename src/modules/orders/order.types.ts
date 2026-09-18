export type OrderStatus =
  | "PENDING_PAYMENT"
  | "PAID"
  | "PROCESSING"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED"
  | "REFUNDED";

export type PaymentStatus = "PENDING" | "PAID" | "FAILED" | "REFUNDED";

export const ORDER_STATUS = {
  PENDING_PAYMENT: "PENDING_PAYMENT",
  PAID: "PAID",
  PROCESSING: "PROCESSING",
  SHIPPED: "SHIPPED",
  DELIVERED: "DELIVERED",
  CANCELLED: "CANCELLED",
  REFUNDED: "REFUNDED",
} as const;

export const PAYMENT_STATUS = {
  PENDING: "PENDING",
  PAID: "PAID",
  FAILED: "FAILED",
  REFUNDED: "REFUNDED",
} as const;

/**
 * Which status changes are allowed. Enforce this in the service so a
 * client can never jump e.g. PAID -> DELIVERED directly.
 */
export const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING_PAYMENT: ["PAID", "CANCELLED"],
  PAID: ["PROCESSING", "CANCELLED"],
  PROCESSING: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
  REFUNDED: [],
};

export interface PlaceOrderInput {
  addressId: string;
  idempotencyKey?: string;
}

export interface OrderListQueryInput {
  page?: string;
  limit?: string;
  status?: OrderStatus;
}

export interface UpdateOrderStatusInput {
  status: OrderStatus;
}

export interface OrderItemSnapshot {
  productId: string;
  sellerId: string;
  name: string;
  unitPrice: number; // in paise
  quantity: number;
  variantOptionId?: string;
  image?: string;
}
