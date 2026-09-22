import { Wishlist } from "./wishlist.model";
import { Product } from "../products/product.model";
import { ApiError } from "../../common/utils/apiError.util";
import { AddWishlistItemInput } from "./wishlist.types";

export const getWishlist = async (userId: string) => {
  const wishlist = await Wishlist.findOne({ userId }).populate({
    path: "items.productId",
    select: "name images price discountPrice stock isActive",
  });

  if (!wishlist) {
    // No wishlist yet is a normal state for a new user, not an error.
    return { userId, items: [] };
  }

  return wishlist;
};

/**
 * Idempotent: wishlisting a product that's already saved is a no-op, not an
 * error -- that matches what a "heart"/toggle button in the UI expects.
 */
export const addWishlistItem = async (
  userId: string,
  data: AddWishlistItemInput,
) => {
  const { productId } = data;

  const product = await Product.findById(productId);
  if (!product || !product.isActive) {
    throw new ApiError(404, "Product not found");
  }

  let wishlist = await Wishlist.findOne({ userId });
  if (!wishlist) {
    wishlist = await Wishlist.create({ userId, items: [] });
  }

  const existingItem = wishlist.items.find(
    (item) => item.productId.toString() === productId,
  );

  if (existingItem) {
    return existingItem;
  }

  wishlist.items.push({ productId } as any);
  await wishlist.save();

  return wishlist.items[wishlist.items.length - 1];
};

export const removeWishlistItem = async (
  userId: string,
  productId: string,
) => {
  const wishlist = await Wishlist.findOne({ userId });
  if (!wishlist) {
    throw new ApiError(404, "Wishlist item not found");
  }

  const existingItem = wishlist.items.find(
    (item) => item.productId.toString() === productId,
  );

  if (!existingItem) {
    throw new ApiError(404, "Wishlist item not found");
  }

  existingItem.deleteOne();
  await wishlist.save();

  return { removed: true, productId };
};
