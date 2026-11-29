import { Schema, model, Types } from "mongoose";

/**
 * One-time passwords, keyed like the old Redis keys ("email:user@example.com")
 * so call sites did not have to change shape.
 *
 * MongoDB is the source of truth: a Redis outage must not break signup or
 * password reset. See session.model.ts for the same reasoning applied to
 * refresh tokens.
 *
 * As with sessions, expiry is enforced twice -- the TTL index reaps documents
 * roughly once a minute, so reads also filter on `expiresAt` rather than
 * trusting the sweep to have run.
 */
const otpSchema = new Schema(
  {
    key: { type: String, required: true, unique: true },
    otp: { type: String, required: true },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true },
);

// Mongo deletes the document once `expiresAt` passes.
otpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export type OtpDocument = InstanceType<typeof Otp>;
export const Otp = model("Otp", otpSchema, "otps");
export type OtpId = Types.ObjectId;
