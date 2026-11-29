import crypto from "crypto";
import jwt from "jsonwebtoken";

import { Session } from "../../modules/auth/session.model";

const ACCESS_SECRET = process.env.ACCESS_TOKEN_SECRET!;
const REFRESH_SECRET = process.env.REFRESH_TOKEN_SECRET!;
const REFRESH_TTL_SECONDS = 7 * 24 * 60 * 60;

const hashRefreshToken = (refreshToken: string) =>
  crypto.createHash("sha256").update(refreshToken).digest("hex");

export const generateAccessToken = (userId: string) => {
  return jwt.sign({ userId }, ACCESS_SECRET, { expiresIn: "15m" });
};

export const generateRefreshToken = (userId: string) => {
  return jwt.sign({ userId }, REFRESH_SECRET, { expiresIn: "7d" });
};

/**
 * Persists a refresh token for a user, replacing any session they already had.
 *
 * Takes the raw token and hashes it here so callers never deal with the
 * storage format. Deleting first keeps the previous behaviour of one active
 * refresh token per user -- drop the `deleteMany` to allow several devices.
 */
export const storeRefreshToken = async (
  userId: string,
  refreshToken: string,
) => {
  await Session.deleteMany({ userId });

  await Session.create({
    userId,
    tokenHash: hashRefreshToken(refreshToken),
    expiresAt: new Date(Date.now() + REFRESH_TTL_SECONDS * 1000),
  });
};

/** True when this exact refresh token is still an active session. */
export const verifyStoredRefreshToken = async (
  userId: string,
  refreshToken: string,
) => {
  const session = await Session.findOne({
    userId,
    tokenHash: hashRefreshToken(refreshToken),
    expiresAt: { $gt: new Date() },
  });

  return Boolean(session);
};

export const deleteRefreshToken = async (userId: string) => {
  await Session.deleteMany({ userId });
};
