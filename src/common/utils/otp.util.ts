import redis from "../config/redis";

const OTP_TTL_SECONDS = 10 * 60;

export const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

export const setOtp = async (key: string, otp: string) => {
  await redis.set(`otp:${key}`, otp, "EX", OTP_TTL_SECONDS);
};

export const getOtp = async (key: string) => {
  return redis.get(`otp:${key}`);
};

export const deleteOtp = async (key: string) => {
  await redis.del(`otp:${key}`);
};
