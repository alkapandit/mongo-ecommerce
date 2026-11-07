import { Address } from "./address.model";
import { ApiError } from "../../common/utils/apiError.util";
import { CreateAddressInput, UpdateAddressInput } from "./address.types";
import { cacheGet, cacheSet, cacheDel } from "../../common/utils/cache.util";

const ADDRESS_CACHE_TTL_SECONDS = 300;

export const getAllAddress = async (id: string) => {
  const cacheKey = `addresses:${id}`;
  const cached = await cacheGet(cacheKey);
  if (cached) {
    return JSON.parse(cached);
  }

  const result = await Address.find({ userId: id });

  // A brand-new user with zero saved addresses is a normal state, not an
  // error -- same convention as the cart/wishlist "empty" responses.
  await cacheSet(cacheKey, JSON.stringify(result), ADDRESS_CACHE_TTL_SECONDS);

  return result;
};

export const getAddress = async (id: string) => {
  const cacheKey = `address:${id}`;
  const cached = await cacheGet(cacheKey);
  if (cached) {
    return JSON.parse(cached);
  }

  const result = await Address.findById(id);
  if (!result) {
    throw new ApiError(404, "Address not found!");
  }

  await cacheSet(cacheKey, JSON.stringify(result), ADDRESS_CACHE_TTL_SECONDS);

  return result;
};

export const createAddress = async (data: CreateAddressInput) => {
  const result = await Address.create(data);

  if (!result) {
    throw new ApiError(500, "Error in adding address!");
  }

  await cacheDel(`addresses:${data.userId}`);

  return result;
};
export const updateAddress = async (data: UpdateAddressInput) => {
  const result = await Address.findByIdAndUpdate(data?.id, data, {
    new: true,
  });

  if (!result) {
    throw new ApiError(500, "Error in updating address!");
  }

  await cacheDel(`address:${result.id}`, `addresses:${result.userId}`);

  return result;
};
export const deleteAddress = async (id: string) => {
  const result = await Address.findByIdAndDelete(id);

  if (!result) {
    throw new ApiError(500, "Error in deleting address!");
  }

  await cacheDel(`address:${id}`, `addresses:${result.userId}`);

  return result;
};
