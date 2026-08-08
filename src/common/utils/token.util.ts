import jwt from "jsonwebtoken";
import redis from "../config/redis";

const ACCESS_SECRET = process.env.ACCESS_TOKEN_SECRET!;
const REFRESH_SECRET = process.env.REFRESH_TOKEN_SECRET!;
const REFRESH_TTL_SECONDS = 7 * 24 * 60 * 60;

export const generateAccessToken = (userId: string) => {
  return jwt.sign({ userId }, ACCESS_SECRET, { expiresIn: "15m" });
};

export const generateRefreshToken = (userId: string) => {
  return jwt.sign({ userId }, REFRESH_SECRET, { expiresIn: "7d" });
};

export const storeRefreshToken = async (userId: string, hashedToken: string) => {
  await redis.set(`refreshToken:${userId}`, hashedToken, "EX", REFRESH_TTL_SECONDS);
};

export const getStoredRefreshToken = async (userId: string) => {
  return redis.get(`refreshToken:${userId}`);
};

export const deleteRefreshToken = async (userId: string) => {
  await redis.del(`refreshToken:${userId}`);
};
