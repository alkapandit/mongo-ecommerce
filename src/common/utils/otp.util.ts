import crypto from "crypto";

import { Otp } from "../../modules/auth/otp.model";

const OTP_TTL_SECONDS = 10 * 60;

/**
 * Six-digit OTP drawn from a CSPRNG.
 *
 * `Math.random()` is not cryptographically secure and its output is
 * predictable from previous values, which matters for a code that grants
 * account access. `randomInt` is uniform over the range and safe here.
 */
export const generateOTP = () => {
  return crypto.randomInt(100000, 1000000).toString();
};

/** Stores an OTP, replacing any code already outstanding for this key. */
export const setOtp = async (key: string, otp: string) => {
  await Otp.findOneAndUpdate(
    { key: `otp:${key}` },
    {
      otp,
      expiresAt: new Date(Date.now() + OTP_TTL_SECONDS * 1000),
    },
    { upsert: true },
  );
};

export const getOtp = async (key: string) => {
  const record = await Otp.findOne({
    key: `otp:${key}`,
    expiresAt: { $gt: new Date() },
  });

  return record?.otp ?? null;
};

export const deleteOtp = async (key: string) => {
  await Otp.deleteOne({ key: `otp:${key}` });
};
