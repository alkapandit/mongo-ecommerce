import { Schema, model } from "mongoose";

const cartItemSchema = new Schema(
  {
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    variantOptionId: { type: Schema.Types.ObjectId },
    quantity: { type: Number, default: 1 },
  },
  { timestamps: true },
);

const cartSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    cartItems: { type: [cartItemSchema], default: [] },
  },
  { timestamps: true },
);

export const Cart = model("Cart", cartSchema, "carts");
