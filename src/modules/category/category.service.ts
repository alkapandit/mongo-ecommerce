import { Category } from "./category.model";
import { Product } from "../products/product.model";
import { ApiError } from "../../common/utils/apiError.util";
import { CreateCategoryInput, UpdateCategoryInput } from "./category.types";

export const getAllCategories = async () => {
  return await Category.find();
};

export const getCategoryById = async (id: string) => {
  const category = await Category.findById(id);

  if (!category) {
    throw new ApiError(404, "Category not found!");
  }
  return category;
};

export const createCategory = async (data: CreateCategoryInput) => {
  const existingCategory = await Category.findOne({ name: data.name });

  if (existingCategory) {
    throw new ApiError(409, "Category already exists");
  }

  const category = await Category.create(data);

  if (!category) {
    throw new ApiError(500, "Error in creating category!");
  }

  return category;
};

export const updateCategory = async (data: UpdateCategoryInput) => {
  const category = await Category.findById(data.id);

  if (!category) {
    throw new ApiError(404, "Category not found");
  }

  const existingCategory = await Category.findOne({
    name: data.name,
    _id: { $ne: data.id },
  });

  if (existingCategory) {
    throw new ApiError(409, "Category already exists");
  }

  return await Category.findByIdAndUpdate(
    data.id,
    { name: data.name },
    { new: true },
  );
};

export const deleteCategoryById = async (id: string) => {
  const existingCategory = await Category.findById(id);

  if (!existingCategory) {
    throw new ApiError(404, "Category not found");
  }

  // Check if category is used in any product
  const linkedProduct = await Product.findOne({ categoryId: id });

  if (linkedProduct) {
    throw new ApiError(
      400,
      "Category cannot be deleted because it is linked to products",
    );
  }

  await Category.findByIdAndDelete(id);

  return null;
};
