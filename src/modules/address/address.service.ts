import { Address } from "./address.model";
import { ApiError } from "../../common/utils/apiError.util";
import { CreateAddressInput, UpdateAddressInput } from "./address.types";

export const getAllAddress = async (id: string) => {
  const result = await Address.find({ userId: id });

  if (!result || result.length === 0) {
    throw new ApiError(404, "No Address found!");
  }

  return result;
};

export const getAddress = async (id: string) => {
  const result = await Address.findById(id);
  if (!result) {
    throw new ApiError(404, "Address not found!");
  }

  return result;
};

export const createAddress = async (data: CreateAddressInput) => {
  const result = await Address.create(data);

  if (!result) {
    throw new ApiError(500, "Error in adding address!");
  }

  return result;
};
export const updateAddress = async (data: UpdateAddressInput) => {
  const result = await Address.findByIdAndUpdate(data?.id, data, {
    new: true,
  });

  if (!result) {
    throw new ApiError(500, "Error in updating address!");
  }

  return result;
};
export const deleteAddress = async (id: string) => {
  const result = await Address.findByIdAndDelete(id);

  if (!result) {
    throw new ApiError(500, "Error in deleting address!");
  }

  return result;
};
