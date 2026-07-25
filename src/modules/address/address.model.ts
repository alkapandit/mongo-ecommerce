import { Schema, model } from "mongoose";

export type AddressType = "HOME" | "OFFICE" | "WAREHOUSE";

const addressSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ["HOME", "OFFICE", "WAREHOUSE"],
      required: true,
    },

    addressLine1: { type: String, required: true },
    addressLine2: { type: String },
    city: { type: String, required: true },
    state: { type: String, required: true },
    country: { type: String, required: true },
    pincode: { type: String, required: true },

    isDefault: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export const Address = model("Address", addressSchema, "addresses");
