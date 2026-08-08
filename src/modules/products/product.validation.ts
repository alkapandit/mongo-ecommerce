import { z } from "zod";

const objectIdValidation = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid ID format");

const variantOptionValidation = z.object({
  value: z.string(),
  price: z.number().optional(),
  stock: z.number().optional(),
});

const productVariantValidation = z.object({
  name: z.string(),
  options: z.array(variantOptionValidation), // ✅ IMPORTANT
});

// ✅ Dimensions schema
const dimensionsValidation = z.object({
  length: z.number().optional(),
  width: z.number().optional(),
  height: z.number().optional(),
});

// ✅ Main Product Schema
export const addProductValidationSchema = z.array(
  z.object({
    name: z.string().min(1, "Product name is required"),

    description: z.string().optional(),

    price: z.number().positive("Price must be > 0"),

    discountPrice: z.number().optional(),

    categoryId: objectIdValidation,

    subCategoryId: objectIdValidation.optional(),

    brand: z.string().optional(),

    sku: z.string().optional(),

    stock: z.number().int().min(0, "Stock cannot be negative"),

    images: z
      .array(z.string().url("Invalid image URL"))
      .min(1, "At least one image is required"),

    isActive: z.boolean().optional(),

    isFeatured: z.boolean().optional(),

    tags: z.array(z.string()).optional(),

    weight: z.number().optional(),

    dimensions: dimensionsValidation.optional(),

    variants: z.array(productVariantValidation).optional(),

    createdBy: objectIdValidation,
  }),
);

export const updateProductValidationSchema = z.object({
  id: z.string().min(1, "Product ID is required"),
  name: z.string().min(1, "Product name is required"),

  description: z.string().optional(),

  price: z.number().positive("Price must be > 0"),

  discountPrice: z.number().optional(),

  categoryId: objectIdValidation.optional(),

  subCategoryId: objectIdValidation.optional(),

  brand: z.string().optional(),

  sku: z.string().optional(),

  stock: z.number().int().min(0, "Stock cannot be negative"),

  images: z.array(z.string().url("Invalid image URL")).optional(),

  isActive: z.boolean().optional(),

  isFeatured: z.boolean().optional(),

  tags: z.array(z.string()).optional(),

  weight: z.number().optional(),

  dimensions: dimensionsValidation.optional(),

  variants: z.array(productVariantValidation).optional(),

  createdBy: objectIdValidation.optional(),
});

export const deleteProductValidationSchema = z.object({
  id: z.array(z.string()),
});
