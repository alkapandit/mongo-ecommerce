import { User } from "./user.model";
import { ApiError } from "../../common/utils/apiError.util";
import { UpdateUserInput } from "./user.types";

export const getUserById = async (id: string) => {
  const user = await User.findById(id).select(
    "firstName lastName email phone isEmailVerified isPhoneVerified createdAt updatedAt",
  );

  if (!user) {
    throw new ApiError(404, "User not found!");
  }

  return user;
};

export const updateProfile = async (id: string, data: UpdateUserInput) => {
  const user = await User.findById(id);
  if (!user) {
    throw new ApiError(404, "User not found!");
  }

  const updatedUser = await User.findByIdAndUpdate(id, data, { new: true });

  return updatedUser;
};
