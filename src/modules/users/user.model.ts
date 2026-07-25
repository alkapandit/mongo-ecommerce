import { Schema, model, Types } from "mongoose";

export type UserRole = "BUYER" | "SELLER" | "BOTH" | "ADMIN";
export type UserStatus = "ACTIVE" | "INACTIVE" | "BLOCKED";
export type KycStatus = "PENDING" | "VERIFIED" | "REJECTED";
export type SignatureType = "DRAWN" | "TYPED";

const buyerProfileSchema = new Schema(
  {
    defaultShippingAddressId: { type: Schema.Types.ObjectId, ref: "Address" },
    walletBalance: { type: Number, default: 0 },
    preferredPaymentMethod: { type: String },
  },
  { _id: false },
);

const sellerProfileSchema = new Schema(
  {
    storeName: { type: String },
    storeDescription: { type: String },

    gstNumber: { type: String },
    panNumber: { type: String },

    bankAccountNumber: { type: String },
    bankIfsc: { type: String },

    kycStatus: {
      type: String,
      enum: ["PENDING", "VERIFIED", "REJECTED"],
      default: "PENDING",
    },
    signatureType: { type: String, enum: ["DRAWN", "TYPED"] },
    signatureUrl: { type: String },
    signatureText: { type: String },
    signedAt: { type: Date },

    rating: { type: Number, default: 0 },
    totalSales: { type: Number, default: 0 },
  },
  { _id: false },
);

const userSchema = new Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, required: true },
    refreshToken: { type: String },

    phone: { type: String, unique: true, sparse: true },
    firstName: { type: String },
    lastName: { type: String },

    emailOtp: { type: String },
    phoneOtp: { type: String },
    otpExpiry: { type: Date },

    role: {
      type: String,
      enum: ["BUYER", "SELLER", "BOTH", "ADMIN"],
      default: "BUYER",
    },
    isEmailVerified: { type: Boolean, default: false },
    isPhoneVerified: { type: Boolean, default: false },

    status: {
      type: String,
      enum: ["ACTIVE", "INACTIVE", "BLOCKED"],
      default: "ACTIVE",
    },
    lastLoginAt: { type: Date },

    buyer: { type: buyerProfileSchema, default: undefined },
    seller: { type: sellerProfileSchema, default: undefined },
  },
  { timestamps: true },
);

export type UserDocument = InstanceType<typeof User>;
export const User = model("User", userSchema, "users");
export type UserId = Types.ObjectId;
