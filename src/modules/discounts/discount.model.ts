import { Schema, model } from "mongoose";

const discountSchema = new Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    description: { type: String },

    type: { type: String, enum: ["PERCENTAGE", "FLAT"], required: true },
    value: { type: Number, required: true, min: 0 }, // % (0-100) for PERCENTAGE, or a flat amount

    minOrderValue: { type: Number, default: 0 },
    maxDiscountAmount: { type: Number }, // caps a PERCENTAGE discount; ignored for FLAT

    validFrom: { type: Date, required: true },
    validUntil: { type: Date, required: true },

    usageLimit: { type: Number }, // total redemptions allowed across all users; unset = unlimited
    usageLimitPerUser: { type: Number, default: 1 },
    usedCount: { type: Number, default: 0 },

    // Optional scoping: empty/unset means the coupon applies store-wide.
    applicableCategoryIds: {
      type: [Schema.Types.ObjectId],
      ref: "Category",
      default: [],
    },

    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

discountSchema.index({ isActive: 1, validFrom: 1, validUntil: 1 });

export type DiscountDocument = InstanceType<typeof Discount>;
export const Discount = model("Discount", discountSchema, "discounts");
