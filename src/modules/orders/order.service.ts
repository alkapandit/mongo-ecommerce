import mongoose, { Types } from "mongoose";
import { Order } from "./order.model";
import { Cart } from "../cart/cart.model";
import { Product } from "../products/product.model";
import { Address } from "../address/address.model";
import {
  cacheGet,
  cacheSet,
  cacheSetNx,
  cacheDel,
  cacheInvalidatePattern,
} from "../../common/utils/cache.util";
import { ApiError } from "../../common/utils/apiError.util";
import { HTTP_STATUS } from "../../constants/httpStatus.constant";
import {
  ALLOWED_TRANSITIONS,
  OrderItemSnapshot,
  OrderListQueryInput,
  OrderStatus,
  PlaceOrderInput,
} from "./order.types";

const IDEMPOTENCY_TTL_SECONDS = 60 * 60 * 24; // keep the reply for 24h
const IDEMPOTENCY_IN_FLIGHT = "IN_FLIGHT";

const MAX_ORDERS_PAGE_LIMIT = 50;
const MY_ORDERS_CACHE_TTL_SECONDS = 30;

// Exported so placeOrder / cancelOrder / updateOrderStatus can bust this
// user's cached pages whenever their orders actually change.
export const invalidateMyOrdersCache = (userId: string) =>
  cacheInvalidatePattern(`orders:${userId}:*`);

// One stock decrement to run inside the transaction.
type StockOp = {
  productId: string;
  quantity: number;
  variantOptionId?: string; // set only when the option tracks its own stock
};

const findVariantOption = (product: any, variantOptionId: string) => {
  for (const variant of product.variants ?? []) {
    const opt = variant.options.id(variantOptionId);
    if (opt) return opt;
  }
  return null;
};

/**
 * Shipping / tax / coupon rules live here so the rest of placeOrder stays
 * about correctness. All values are in the same unit as Product.price.
 */
const calculatePricing = (subtotal: number) => {
  const discount = 0;
  const shipping = 0;
  const tax = 0;
  return {
    subtotal,
    discount,
    shipping,
    tax,
    total: subtotal - discount + shipping + tax,
  };
};

/**
 * Create an order from the user's cart.
 *
 * Safe to retry: the same idempotencyKey returns the order created the first
 * time instead of placing a second one. Stock is decremented conditionally
 * inside a transaction, so two buyers racing for the last unit cannot both win.
 */
export const placeOrder = async (userId: string, data: PlaceOrderInput) => {
  const { addressId, idempotencyKey } = data;

  // Scope the key to the user: two users may send the same random string.
  const scopedKey = idempotencyKey ? `${userId}:${idempotencyKey}` : undefined;
  const idemCacheKey = scopedKey ? `order:idem:${scopedKey}` : null;

  if (idemCacheKey) {
    const cached = await cacheGet(idemCacheKey);

    if (cached === IDEMPOTENCY_IN_FLIGHT) {
      throw new ApiError(
        HTTP_STATUS.CONFLICT,
        "This order is already being placed. Please wait.",
      );
    }

    if (cached) {
      const existing = await Order.findById(cached);
      if (existing) return existing;
    }

    // Reserve the key so a double-click cannot run two placements at once.
    // If Redis is down this reserves nothing and we fall through to the
    // unique index on Order.idempotencyKey, handled at the 11000 catch below.
    const reserved = await cacheSetNx(
      idemCacheKey,
      IDEMPOTENCY_IN_FLIGHT,
      IDEMPOTENCY_TTL_SECONDS,
    );

    if (!reserved) {
      throw new ApiError(
        HTTP_STATUS.CONFLICT,
        "This order is already being placed. Please wait.",
      );
    }
  }

  try {
    const address = await Address.findOne({ _id: addressId, userId });
    if (!address) {
      throw new ApiError(HTTP_STATUS.NOT_FOUND, "Address not found");
    }

    const cart = await Cart.findOne({ userId }).populate({
      path: "cartItems.productId",
      select:
        "name images price discountPrice stock isActive variants sellerId",
    });

    if (!cart || cart.cartItems.length === 0) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, "Your cart is empty");
    }

    // ---- Validate everything before touching the database ----
    const items: OrderItemSnapshot[] = [];
    const stockOps: StockOp[] = [];
    let subtotal = 0;

    for (const cartItem of cart.cartItems as any[]) {
      const product = cartItem.productId;

      if (!product || !product.isActive) {
        throw new ApiError(
          HTTP_STATUS.BAD_REQUEST,
          "A product in your cart is no longer available",
        );
      }

      const variantOptionId = cartItem.variantOptionId?.toString();
      let option: any = null;

      if (variantOptionId) {
        option = findVariantOption(product, variantOptionId);
        if (!option) {
          throw new ApiError(
            HTTP_STATUS.BAD_REQUEST,
            `Selected variant is no longer available for "${product.name}"`,
          );
        }
      }

      // An option without its own stock falls back to product stock,
      // same rule the cart uses.
      const tracksOwnStock = option && typeof option.stock === "number";
      const availableStock = tracksOwnStock ? option.stock : product.stock;

      if (availableStock < cartItem.quantity) {
        throw new ApiError(
          HTTP_STATUS.CONFLICT,
          `Only ${availableStock} unit(s) of "${product.name}" left in stock`,
        );
      }

      const unitPrice = option?.price ?? product.discountPrice ?? product.price;

      items.push({
        productId: product._id.toString(),
        sellerId: product.sellerId.toString(),
        name: product.name,
        unitPrice,
        quantity: cartItem.quantity,
        variantOptionId,
        image: product.images?.[0],
      });

      stockOps.push({
        productId: product._id.toString(),
        quantity: cartItem.quantity,
        variantOptionId: tracksOwnStock ? variantOptionId : undefined,
      });

      subtotal += unitPrice * cartItem.quantity;
    }

    const pricing = calculatePricing(subtotal);

    // ---- Decrement stock, create the order and clear the cart atomically ----
    const session = await mongoose.startSession();
    let createdOrder: any;

    try {
      await session.withTransaction(async () => {
        for (const op of stockOps) {
          // The $gte guard is what makes this race-safe: if someone else took
          // the last unit between validation and here, modifiedCount is 0.
          const result = op.variantOptionId
            ? await Product.updateOne(
                {
                  _id: op.productId,
                  isActive: true,
                  "variants.options": {
                    $elemMatch: {
                      _id: new Types.ObjectId(op.variantOptionId),
                      stock: { $gte: op.quantity },
                    },
                  },
                },
                { $inc: { "variants.$[].options.$[opt].stock": -op.quantity } },
                {
                  session,
                  arrayFilters: [
                    { "opt._id": new Types.ObjectId(op.variantOptionId) },
                  ],
                },
              )
            : await Product.updateOne(
                {
                  _id: op.productId,
                  isActive: true,
                  stock: { $gte: op.quantity },
                },
                { $inc: { stock: -op.quantity } },
                { session },
              );

          if (result.modifiedCount === 0) {
            const name =
              items.find((i) => i.productId === op.productId)?.name ??
              "A product";
            throw new ApiError(
              HTTP_STATUS.CONFLICT,
              `"${name}" just went out of stock`,
            );
          }
        }

        const [order] = await Order.create(
          [
            {
              userId,
              items,
              shippingAddress: {
                type: address.type,
                addressLine1: address.addressLine1,
                addressLine2: address.addressLine2,
                city: address.city,
                state: address.state,
                country: address.country,
                pincode: address.pincode,
              },
              pricing,
              status: "PENDING_PAYMENT",
              paymentStatus: "PENDING",
              idempotencyKey: scopedKey,
              placedAt: new Date(),
            },
          ],
          { session },
        );

        await Cart.updateOne(
          { _id: cart._id },
          { $set: { cartItems: [] } },
          { session },
        );

        createdOrder = order;
      });

      await invalidateMyOrdersCache(userId);
    } catch (error: any) {
      // Another request with the same key won the unique index race.
      if (error?.code === 11000 && scopedKey) {
        const existing = await Order.findOne({ idempotencyKey: scopedKey });
        if (existing) {
          await cacheSet(
            idemCacheKey!,
            existing._id.toString(),
            IDEMPOTENCY_TTL_SECONDS,
          );
          return existing;
        }
      }
      throw error;
    } finally {
      await session.endSession();
    }

    if (idemCacheKey) {
      await cacheSet(
        idemCacheKey,
        createdOrder._id.toString(),
        IDEMPOTENCY_TTL_SECONDS,
      );
    }

    return createdOrder;
  } catch (error) {
    // Release the reservation so the client can retry after a real failure.
    if (idemCacheKey) {
      const current = await cacheGet(idemCacheKey);
      if (current === IDEMPOTENCY_IN_FLIGHT) {
        await cacheDel(idemCacheKey);
      }
    }
    throw error;
  }
};

/**
 * Buyer: paginated list of own orders, optional status filter.
 */
export const getMyOrders = async (
  userId: string,
  query: OrderListQueryInput,
) => {
  const { page = "1", limit = "10", status } = query;

  const pageNumber = Number(page) || 1;
  const limitNumber = Math.min(Number(limit) || 10, MAX_ORDERS_PAGE_LIMIT);
  const skip = (pageNumber - 1) * limitNumber;

  const cacheKey = `orders:${userId}:${JSON.stringify({ pageNumber, limitNumber, status })}`;
  const cached = await cacheGet(cacheKey);
  if (cached) {
    return JSON.parse(cached);
  }

  const where: Record<string, unknown> = { userId };
  if (status) {
    where.status = status;
  }

  const [orders, total] = await Promise.all([
    Order.find(where).sort({ createdAt: -1 }).skip(skip).limit(limitNumber),
    Order.countDocuments(where),
  ]);

  const result = {
    data: orders,
    meta: {
      total,
      page: pageNumber,
      limit: limitNumber,
      totalPages: Math.ceil(total / limitNumber),
    },
  };

  await cacheSet(cacheKey, JSON.stringify(result), MY_ORDERS_CACHE_TTL_SECONDS);

  return result;
};

/**
 * Order detail. Allowed if requester is the buyer, a seller with an item in
 * the order, or an admin.
 *
 * NOTE: returns the order as-is, including every seller's line items. If two
 * competing sellers ever share one order, seller B currently sees seller A's
 * items/pricing here too. Revisit if that turns out to matter for this
 * marketplace — filtering `items` down to the requester's own would fix it.
 */
export const getOrderById = async (
  orderId: string,
  requesterId: string,
  requesterRole: string,
) => {
  const order = await Order.findById(orderId);
  if (!order) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Order not found");
  }

  const isBuyer = order.userId.toString() === requesterId;
  const isAdmin = requesterRole === "ADMIN";
  const isSeller = (order.items as any[]).some(
    (item) => item.sellerId.toString() === requesterId,
  );

  if (!isBuyer && !isAdmin && !isSeller) {
    throw new ApiError(HTTP_STATUS.FORBIDDEN, "You cannot access this order");
  }

  return order;
};

/**
 * Buyer cancels. Only from PENDING_PAYMENT / PAID / PROCESSING (enforced via
 * ALLOWED_TRANSITIONS). Restocks every item in a transaction.
 *
 * NOTE: if the order was PAID, this does NOT talk to a payment gateway —
 * payment.service.ts is still an empty stub. paymentStatus is left untouched
 * on purpose so we never claim a refund happened when it didn't; wire the
 * real refund call in here once that module exists.
 */
export const cancelOrder = async (
  orderId: string,
  userId: string,
  reason?: string,
) => {
  const order = await Order.findOne({ _id: orderId, userId });
  if (!order) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Order not found");
  }

  const allowedNextStatuses = ALLOWED_TRANSITIONS[order.status as OrderStatus];
  if (!allowedNextStatuses.includes("CANCELLED")) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      `Order cannot be cancelled from status ${order.status}`,
    );
  }

  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      for (const item of order.items as any[]) {
        if (item.variantOptionId) {
          await Product.updateOne(
            { _id: item.productId },
            {
              $inc: { "variants.$[].options.$[opt].stock": item.quantity },
            },
            {
              session,
              arrayFilters: [{ "opt._id": item.variantOptionId }],
            },
          );
        } else {
          await Product.updateOne(
            { _id: item.productId },
            { $inc: { stock: item.quantity } },
            { session },
          );
        }
      }

      order.status = "CANCELLED";
      order.cancelledAt = new Date();
      order.cancelReason = reason;

      await order.save({ session });
    });
  } finally {
    await session.endSession();
  }

  await invalidateMyOrdersCache(userId);

  return order;
};

/**
 * Seller: orders that contain at least one of the seller's items.
 */
export const getSellerOrders = async (
  sellerId: string,
  query: OrderListQueryInput,
) => {
  const { page = "1", limit = "10", status } = query;

  const pageNumber = Number(page) || 1;
  const limitNumber = Math.min(Number(limit) || 10, MAX_ORDERS_PAGE_LIMIT);
  const skip = (pageNumber - 1) * limitNumber;

  const where: Record<string, unknown> = { "items.sellerId": sellerId };
  if (status) {
    where.status = status;
  }

  const [orders, total] = await Promise.all([
    Order.find(where).sort({ createdAt: -1 }).skip(skip).limit(limitNumber),
    Order.countDocuments(where),
  ]);

  return {
    data: orders,
    meta: {
      total,
      page: pageNumber,
      limit: limitNumber,
      totalPages: Math.ceil(total / limitNumber),
    },
  };
};

/**
 * Seller/admin moves order along the lifecycle.
 * Verifies the requester owns an item in the order (or is an admin), checks
 * ALLOWED_TRANSITIONS, and stamps the relevant timestamp.
 *
 * Moving to CANCELLED is delegated to cancelOrder so restocking stays in one
 * place, whether the buyer, a seller, or an admin triggers it.
 */
export const updateOrderStatus = async (
  orderId: string,
  requesterId: string,
  requesterRole: string,
  status: OrderStatus,
) => {
  const order = await Order.findById(orderId);
  if (!order) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Order not found");
  }

  const isAdmin = requesterRole === "ADMIN";
  const isSeller = (order.items as any[]).some(
    (item) => item.sellerId.toString() === requesterId,
  );

  if (!isAdmin && !isSeller) {
    throw new ApiError(HTTP_STATUS.FORBIDDEN, "You cannot update this order");
  }

  const allowedNextStatuses = ALLOWED_TRANSITIONS[order.status as OrderStatus];
  if (!allowedNextStatuses.includes(status)) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      `Cannot move order from ${order.status} to ${status}`,
    );
  }

  if (status === "CANCELLED") {
    return cancelOrder(
      orderId,
      order.userId.toString(),
      "Cancelled by seller/admin",
    );
  }

  order.status = status;
  if (status === "PAID") {
    order.paymentStatus = "PAID";
    order.paidAt = new Date();
  } else if (status === "SHIPPED") {
    order.shippedAt = new Date();
  } else if (status === "DELIVERED") {
    order.deliveredAt = new Date();
  }

  await order.save();

  // A seller/admin action changes what the buyer sees in "my orders".
  await invalidateMyOrdersCache(order.userId.toString());

  return order;
};

/**
 * Called by the expiry job: cancel + restock orders stuck in
 * PENDING_PAYMENT longer than `olderThanMinutes`.
 *
 * Processes one order at a time (reusing cancelOrder) so a single bad order
 * can't block the rest of the batch; the job just retries it next run.
 */
export const expireUnpaidOrders = async (olderThanMinutes = 15) => {
  const cutoff = new Date(Date.now() - olderThanMinutes * 60 * 1000);

  const staleOrders = await Order.find({
    status: "PENDING_PAYMENT",
    placedAt: { $lt: cutoff },
  }).select("_id userId");

  let expiredCount = 0;

  for (const staleOrder of staleOrders) {
    try {
      await cancelOrder(
        staleOrder._id.toString(),
        staleOrder.userId.toString(),
        "Automatically cancelled: payment not received in time",
      );
      expiredCount += 1;
    } catch (error) {
      // Don't let one bad order stop the rest of the batch.
      console.error(`Failed to expire order ${staleOrder._id}:`, error);
    }
  }

  return { expiredCount, totalCandidates: staleOrders.length };
};
