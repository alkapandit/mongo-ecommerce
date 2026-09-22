import { Discount } from "./discount.model";
import { Cart } from "../cart/cart.model";
import redis from "../../common/config/redis";
import { ApiError } from "../../common/utils/apiError.util";
import {
  ApplyDiscountInput,
  CreateDiscountInput,
  DiscountListQueryInput,
  UpdateDiscountInput,
} from "./discount.types";

const MAX_DISCOUNTS_PAGE_LIMIT = 50;
const DISCOUNTS_CACHE_TTL_SECONDS = 60;

const invalidateDiscountsCache = async () => {
  const keys = await redis.keys("discounts:*");
  if (keys.length) {
    await redis.del(...keys);
  }
};

/** Admin: paginated list, optional isActive / code-substring filter. */
export const getAllDiscounts = async (query: DiscountListQueryInput) => {
  const { page = "1", limit = "10", isActive, search } = query;

  const pageNumber = Number(page) || 1;
  const limitNumber = Math.min(Number(limit) || 10, MAX_DISCOUNTS_PAGE_LIMIT);
  const skip = (pageNumber - 1) * limitNumber;

  const cacheKey = `discounts:${JSON.stringify({ pageNumber, limitNumber, isActive, search })}`;
  const cached = await redis.get(cacheKey);
  if (cached) {
    return JSON.parse(cached);
  }

  const where: Record<string, unknown> = {
    ...(isActive !== undefined && { isActive: isActive === "true" }),
    ...(search && { code: { $regex: search, $options: "i" } }),
  };

  const [discounts, total] = await Promise.all([
    Discount.find(where)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNumber),
    Discount.countDocuments(where),
  ]);

  const result = {
    data: discounts,
    meta: {
      total,
      page: pageNumber,
      limit: limitNumber,
      totalPages: Math.ceil(total / limitNumber),
    },
  };

  await redis.set(
    cacheKey,
    JSON.stringify(result),
    "EX",
    DISCOUNTS_CACHE_TTL_SECONDS,
  );

  return result;
};

export const getDiscountById = async (id: string) => {
  const discount = await Discount.findById(id);
  if (!discount) {
    throw new ApiError(404, "Discount not found");
  }
  return discount;
};

export const createDiscount = async (data: CreateDiscountInput) => {
  const existing = await Discount.findOne({ code: data.code });
  if (existing) {
    throw new ApiError(409, `Discount code "${data.code}" already exists`);
  }

  const discount = await Discount.create(data);

  await invalidateDiscountsCache();

  return discount;
};

export const updateDiscount = async (data: UpdateDiscountInput) => {
  const { id, ...updates } = data;

  const discount = await Discount.findByIdAndUpdate(id, updates, {
    new: true,
  });
  if (!discount) {
    throw new ApiError(404, "Discount not found");
  }

  await invalidateDiscountsCache();

  return discount;
};

export const deleteDiscount = async (id: string) => {
  const discount = await Discount.findByIdAndDelete(id);
  if (!discount) {
    throw new ApiError(404, "Discount not found");
  }

  await invalidateDiscountsCache();

  return discount;
};

/**
 * Buyer: preview what a coupon code is worth against the user's current
 * cart. Read-only -- it does NOT increment usedCount or record a
 * redemption. Actual consumption belongs at order-placement time, once the
 * order module accepts a couponCode (see calculatePricing in
 * order.service.ts) and can atomically enforce usageLimit inside its
 * transaction; this endpoint only answers "is this code valid right now,
 * and what would it save me".
 */
export const applyDiscount = async (
  userId: string,
  data: ApplyDiscountInput,
) => {
  const code = data.code.trim().toUpperCase();

  const discount = await Discount.findOne({ code });
  if (!discount || !discount.isActive) {
    throw new ApiError(404, "Invalid or inactive coupon code");
  }

  const now = new Date();
  if (now < discount.validFrom || now > discount.validUntil) {
    throw new ApiError(400, "This coupon is not valid right now");
  }

  if (
    discount.usageLimit != null &&
    discount.usedCount >= discount.usageLimit
  ) {
    throw new ApiError(400, "This coupon has reached its usage limit");
  }

  // Subtotal is computed from the buyer's own cart on the server -- never
  // trust a client-supplied amount here, or anyone could fabricate a
  // subtotal to unlock a bigger discount or dodge minOrderValue.
  const cart = await Cart.findOne({ userId }).populate({
    path: "cartItems.productId",
    select: "price discountPrice isActive",
  });

  if (!cart || cart.cartItems.length === 0) {
    throw new ApiError(400, "Your cart is empty");
  }

  let subtotal = 0;
  for (const item of cart.cartItems as any[]) {
    const product = item.productId;
    if (!product || !product.isActive) continue;
    const unitPrice = product.discountPrice ?? product.price;
    subtotal += unitPrice * item.quantity;
  }

  if (subtotal < discount.minOrderValue) {
    throw new ApiError(
      400,
      `Add ${discount.minOrderValue - subtotal} more to your cart to use this coupon`,
    );
  }

  let discountAmount =
    discount.type === "PERCENTAGE"
      ? (subtotal * discount.value) / 100
      : discount.value;

  if (discount.maxDiscountAmount) {
    discountAmount = Math.min(discountAmount, discount.maxDiscountAmount);
  }

  // Never discount more than the order is actually worth.
  discountAmount = Math.min(discountAmount, subtotal);

  return {
    code: discount.code,
    subtotal,
    discountAmount,
    total: subtotal - discountAmount,
  };
};
