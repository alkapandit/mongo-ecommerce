import { Cart } from "./cart.model";
import { Product } from "../products/product.model";
import { ApiError } from "../../common/utils/apiError.util";
import { AddCartItemInput } from "./cart.types";
import { updateCartItemSchema } from "./cart.validation";

const findVariantOption = (product: any, variantOptionId: string) => {
  for (const variant of product.variants ?? []) {
    const opt = variant.options.id(variantOptionId);
    if (opt) return opt;
  }
  return null;
};

export const getAllCartList = async (userId: string) => {
  const cart = await Cart.findOne({ userId }).populate({
    path: "cartItems.productId",
    select: "name images price discountPrice stock isActive variants",
  });

  if (!cart) {
    // No cart yet is a normal state for a new user, not necessarily an error
    return { userId, cartItems: [] };
  }

  const cartItems = cart.cartItems.map((item: any) => {
    const product = item.productId;
    const variantOption =
      item.variantOptionId && product
        ? findVariantOption(product, item.variantOptionId.toString())
        : null;

    return {
      id: item._id,
      quantity: item.quantity,
      product,
      variantOption,
    };
  });

  return { id: cart._id, userId: cart.userId, cartItems };
};

export const getCartDetails = async (cartId: string) => {
  const result = await Cart.findById(cartId);

  if (!result) {
    throw new ApiError(404, "No cart item found!");
  }

  return result;
};

export const addCartItem = async (userId: string, data: AddCartItemInput) => {
  const { productId, quantity, variantOptionId } = data;

  if (quantity < 1) {
    throw new ApiError(400, "Quantity must be at least 1");
  }

  const product = await Product.findById(productId);
  if (!product || !product.isActive) {
    throw new ApiError(404, "Product not found");
  }

  if (product.stock < quantity) {
    throw new ApiError(400, "Insufficient stock");
  }

  let cart = await Cart.findOne({ userId });
  if (!cart) {
    cart = await Cart.create({ userId, cartItems: [] });
  }

  const existingItem = cart.cartItems.find(
    (item) =>
      item.productId.toString() === productId &&
      (item.variantOptionId?.toString() ?? null) ===
        (variantOptionId ?? null),
  );

  if (existingItem) {
    existingItem.quantity += quantity;
  } else {
    cart.cartItems.push({ productId, variantOptionId, quantity } as any);
  }

  await cart.save();

  return (
    existingItem ?? cart.cartItems[cart.cartItems.length - 1]
  );
};

export const updateCartItem = async (
  userId: string,
  cartItemIdParam: string,
  body: unknown,
) => {
  const { quantity, variantOptionId } = updateCartItemSchema.parse(body);

  const cart = await Cart.findOne({ userId });
  if (!cart) {
    throw new ApiError(404, "Cart item not found");
  }

  const cartItem = cart.cartItems.id(cartItemIdParam);
  if (!cartItem) {
    throw new ApiError(404, "Cart item not found");
  }

  // quantity 0 means remove the item
  if (quantity === 0) {
    cartItem.deleteOne();
    await cart.save();
    return { removed: true, cartItemId: cartItemIdParam };
  }

  const product = await Product.findById(cartItem.productId);
  if (!product || !product.isActive) {
    throw new ApiError(400, "This product is no longer available");
  }

  const newVariantId =
    variantOptionId !== undefined
      ? variantOptionId
      : cartItem.variantOptionId?.toString();

  // If a variant is set, validate it belongs to this product and check its stock
  let availableStock = product.stock;

  if (newVariantId) {
    const option = findVariantOption(product, newVariantId);
    if (!option) {
      throw new ApiError(400, "Invalid variant for this product");
    }
    availableStock = option.stock ?? availableStock;
  }

  if (availableStock < quantity) {
    throw new ApiError(400, `Only ${availableStock} unit(s) left in stock`);
  }

  // If switching variants, check for a collision with an existing line
  const variantChanged =
    newVariantId !== cartItem.variantOptionId?.toString();

  if (variantChanged) {
    const conflict = cart.cartItems.find(
      (item) =>
        item.productId.toString() === cartItem.productId.toString() &&
        (item.variantOptionId?.toString() ?? null) ===
          (newVariantId ?? null) &&
        item._id.toString() !== cartItem._id.toString(),
    );

    if (conflict) {
      conflict.quantity += quantity;
      cartItem.deleteOne();
      await cart.save();
      return conflict;
    }
  }

  // Plain update
  cartItem.quantity = quantity;
  cartItem.variantOptionId = newVariantId as any;
  await cart.save();

  return cartItem;
};

export const deleteCartItem = async (
  userId: string,
  cartItemIdParam: string,
) => {
  const cart = await Cart.findOne({ userId });
  if (!cart) {
    throw new ApiError(404, "Cart item not found");
  }

  const cartItem = cart.cartItems.id(cartItemIdParam);
  if (!cartItem) {
    throw new ApiError(404, "Cart item not found");
  }

  cartItem.deleteOne();
  await cart.save();

  return { removed: true, cartItemId: cartItemIdParam };
};
