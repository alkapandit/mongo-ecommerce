import { Order } from "./order.model";
import { ApiError } from "../../common/utils/apiError.util";
import { HTTP_STATUS } from "../../constants/httpStatus.constant";
import {
  OrderListQueryInput,
  OrderStatus,
  PlaceOrderInput,
} from "./order.types";

// NOTE: all functions below are stubs. Replace the `throw` with real logic.

/**
 * Create an order from the user's cart.
 * TODO:
 *  1. Idempotency check in Redis (order:idem:<userId>:<key>)
 *  2. Start mongoose session + withTransaction
 *  3. Load cart (populated) and address (must belong to user)
 *  4. Conditional stock decrement per item: { stock: { $gte: qty } }
 *  5. Build item snapshots + pricing (paise), Order.create([doc], { session })
 *  6. Clear cart
 */
export const placeOrder = async (userId: string, data: PlaceOrderInput) => {
  throw new ApiError(HTTP_STATUS.INTERNAL_SERVER_ERROR, "Not implemented");
};

/**
 * Buyer: paginated list of own orders, optional status filter.
 */
export const getMyOrders = async (
  userId: string,
  query: OrderListQueryInput,
) => {
  throw new ApiError(HTTP_STATUS.INTERNAL_SERVER_ERROR, "Not implemented");
};

/**
 * Order detail. Allowed if requester is the buyer, a seller with an item in
 * the order, or an admin.
 */
export const getOrderById = async (
  orderId: string,
  requesterId: string,
  requesterRole: string,
) => {
  throw new ApiError(HTTP_STATUS.INTERNAL_SERVER_ERROR, "Not implemented");
};

/**
 * Buyer cancels. Only from PENDING_PAYMENT / PAID / PROCESSING.
 * TODO: transaction -> restock items, set CANCELLED, refund if PAID.
 */
export const cancelOrder = async (
  orderId: string,
  userId: string,
  reason?: string,
) => {
  throw new ApiError(HTTP_STATUS.INTERNAL_SERVER_ERROR, "Not implemented");
};

/**
 * Seller: orders that contain at least one of the seller's items.
 */
export const getSellerOrders = async (
  sellerId: string,
  query: OrderListQueryInput,
) => {
  throw new ApiError(HTTP_STATUS.INTERNAL_SERVER_ERROR, "Not implemented");
};

/**
 * Seller/admin moves order along the lifecycle.
 * TODO: verify ownership, check ALLOWED_TRANSITIONS, set timestamps.
 */
export const updateOrderStatus = async (
  orderId: string,
  requesterId: string,
  requesterRole: string,
  status: OrderStatus,
) => {
  throw new ApiError(HTTP_STATUS.INTERNAL_SERVER_ERROR, "Not implemented");
};

/**
 * Called by the expiry job: cancel + restock orders stuck in
 * PENDING_PAYMENT longer than `olderThanMinutes`.
 */
export const expireUnpaidOrders = async (olderThanMinutes = 15) => {
  throw new ApiError(HTTP_STATUS.INTERNAL_SERVER_ERROR, "Not implemented");
};
