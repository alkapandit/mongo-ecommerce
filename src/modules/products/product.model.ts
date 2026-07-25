import { Schema, model } from "mongoose";

const variantOptionSchema = new Schema(
  {
    value: { type: String, required: true },
    price: { type: Number },
    stock: { type: Number },
  },
  { timestamps: false },
);

const productVariantSchema = new Schema(
  {
    name: { type: String, required: true }, // e.g. "Size", "Color"
    options: { type: [variantOptionSchema], default: [] },
  },
  { timestamps: false },
);

const dimensionsSchema = new Schema(
  {
    length: { type: Number },
    width: { type: Number },
    height: { type: Number },
  },
  { _id: false },
);

const productSchema = new Schema(
  {
    sellerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    name: { type: String, required: true },
    description: { type: String },

    price: { type: Number, required: true },
    discountPrice: { type: Number },

    sku: { type: String, unique: true, sparse: true },
    brand: { type: String },

    stock: { type: Number, default: 0 },

    images: { type: [String], default: [] },
    tags: { type: [String], default: [] },

    weight: { type: Number },
    dimensions: { type: dimensionsSchema },

    isActive: { type: Boolean, default: true },
    isFeatured: { type: Boolean, default: false },

    categoryId: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      required: true,
      index: true,
    },
    subCategoryId: { type: Schema.Types.ObjectId, ref: "Category" },

    variants: { type: [productVariantSchema], default: [] },
  },
  { timestamps: true },
);

productSchema.index({ name: "text", description: "text" });

export const Product = model("Product", productSchema, "products");
