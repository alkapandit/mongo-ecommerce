import { Schema, model } from "mongoose";

// Snapshot of a product at purchase time. Never a ref: prices and names
// must not change on old orders when the seller edits the product.
const orderItemSchema = new Schema(
  {
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    sellerId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: true },
    unitPrice: { type: Number, required: true }, // paise
    quantity: { type: Number, required: true, min: 1 },
    variantOptionId: { type: Schema.Types.ObjectId },
    image: { type: String },
  },
  { _id: true, timestamps: false },
);

// Embedded copy of the address at purchase time.
const shippingAddressSchema = new Schema(
  {
    type: { type: String, enum: ["HOME", "OFFICE", "WAREHOUSE"] },
    addressLine1: { type: String, required: true },
    addressLine2: { type: String },
    city: { type: String, required: true },
    state: { type: String, required: true },
    country: { type: String, required: true },
    pincode: { type: String, required: true },
  },
  { _id: false },
);

const pricingSchema = new Schema(
  {
    subtotal: { type: Number, required: true }, // paise
    discount: { type: Number, default: 0 },
    shipping: { type: Number, default: 0 },
    tax: { type: Number, default: 0 },
    total: { type: Number, required: true },
  },
  { _id: false },
);

const orderSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    items: { type: [orderItemSchema], required: true },
    shippingAddress: { type: shippingAddressSchema, required: true },
    pricing: { type: pricingSchema, required: true },

    status: {
      type: String,
      enum: [
        "PENDING_PAYMENT",
        "PAID",
        "PROCESSING",
        "SHIPPED",
        "DELIVERED",
        "CANCELLED",
        "REFUNDED",
      ],
      default: "PENDING_PAYMENT",
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: ["PENDING", "PAID", "FAILED", "REFUNDED"],
      default: "PENDING",
    },
    paymentId: { type: Schema.Types.ObjectId, ref: "Payment" },

    // Used to make POST /order safe to retry (double-click, network retry).
    idempotencyKey: { type: String, unique: true, sparse: true },

    placedAt: { type: Date, default: Date.now },
    paidAt: { type: Date },
    shippedAt: { type: Date },
    deliveredAt: { type: Date },
    cancelledAt: { type: Date },
    cancelReason: { type: String },
  },
  { timestamps: true },
);

orderSchema.index({ userId: 1, createdAt: -1 }); // buyer "my orders"
orderSchema.index({ "items.sellerId": 1, status: 1 }); // seller dashboard
orderSchema.index({ status: 1, createdAt: 1 }); // unpaid-order expiry job

export type OrderDocument = InstanceType<typeof Order>;
export const Order = model("Order", orderSchema, "orders");
