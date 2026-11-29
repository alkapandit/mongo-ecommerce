import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import nodemailer from "nodemailer";

import {
  generateAccessToken,
  generateRefreshToken,
  storeRefreshToken,
  verifyStoredRefreshToken,
  deleteRefreshToken,
} from "../../common/utils/token.util";
import { User } from "../users/user.model";
import { ApiError } from "../../common/utils/apiError.util";
import { HTTP_STATUS } from "../../constants/httpStatus.constant";
import { LoginInput, RegisterInput } from "./auth.types";
import { generateOTP, setOtp, getOtp, deleteOtp } from "../../common/utils/otp.util";

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST, // e.g. "smtp.xyz.com"
  port: Number(process.env.EMAIL_PORT), // usually 587 or 465
  secure: process.env.EMAIL_SECURE === "true",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

export const register = async (data: RegisterInput) => {
  const { email, firstName, lastName, password, phone, userType } = data;

  if (!email || !firstName || !lastName || !password || !phone || !userType) {
    throw new ApiError(HTTP_STATUS?.BAD_REQUEST, "All fields are mandatory!");
  }

  try {
    const isUserExisting = await User.findOne({
      $or: [{ email }, { phone }],
    });

    if (isUserExisting) {
      throw new ApiError(
        409,
        "User with email or phone number already exists!",
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const type = userType.toLowerCase();

    const user = await User.create({
      email,
      firstName,
      lastName,
      phone,
      passwordHash,
      role: type === "seller" ? "SELLER" : "BUYER",
      ...(type === "seller" && { seller: {} }),
      ...(type === "buyer" && { buyer: {} }),
    });

    // Never return passwordHash (or other internal fields) to the client.
    return {
      id: user._id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone,
      role: user.role,
    };
  } catch (error) {
    console.error("Register Error:", error);

    if (error instanceof ApiError) {
      throw error;
    }

    throw new ApiError(
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Something went wrong while registering the user.",
    );
  }
};

export const login = async (data: LoginInput) => {
  const { identifier, password } = data;

  const identifierTrimmed = identifier?.trim();

  if (!identifierTrimmed || !password) {
    throw new ApiError(400, "All fields are required!");
  }

  try {
    const user = await User.findOne({
      $or: [
        { email: identifierTrimmed.toLowerCase() },
        { phone: identifierTrimmed },
      ],
    });

    if (!user) {
      throw new ApiError(404, "User does not exist!");
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);

    if (!isPasswordValid) {
      throw new ApiError(401, "Invalid user credential!");
    }

    const accessToken = generateAccessToken(user.id);
    const refreshToken = generateRefreshToken(user.id);

    if (!accessToken || !refreshToken) {
      throw new ApiError(500, "Error in generating refresh and access token!");
    }

    await storeRefreshToken(user.id, refreshToken);

    return {
      user: {
        id: user._id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
      },
      accessToken,
      refreshToken,
    };
  } catch (error: any) {
    console.error("error in updating refresh token: ", error);

    if (error instanceof ApiError) {
      throw error; // ✅ preserve real error
    }

    throw new ApiError(500, "Failed to login user!");
  }
};

export const logout = async (userId: string) => {
  await deleteRefreshToken(userId);
};

export const refreshToken = async (data: any) => {
  const { refreshToken } = data;
  if (!refreshToken) {
    throw new ApiError(400, "Refresh token is required!");
  }

  try {
    const decoded = jwt.verify(
      refreshToken,
      process.env.REFRESH_TOKEN_SECRET!,
    ) as { userId: string };

    const isActiveSession = await verifyStoredRefreshToken(
      decoded.userId,
      refreshToken,
    );

    if (!isActiveSession) {
      throw new ApiError(401, "Refresh token expired or invalid!");
    }

    const newAccessToken = generateAccessToken(decoded?.userId);

    return newAccessToken;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    console.error("Error in refreshing access token!");
    throw new ApiError(500, "Falied to refresh token!");
  }
};

export const sendEmailOtp = async (email: string) => {
  // Simple email format check
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    throw new ApiError(400, "Invalid email format");
  }

  const user = await User.findOne({ email });
  if (!user) {
    throw new ApiError(404, "Email does not exist!");
  }

  const otp = generateOTP().toString();

  // Store before sending: a delivered code that was never persisted can never
  // be verified. If delivery then fails we roll the code back and report it,
  // rather than leaving the caller to think an unusable OTP is on its way.
  await setOtp(`email:${email}`, otp);

  try {
    const otpSent = await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: email,
      subject: `Your Verification Code - ${otp}`,
      text: `
    Your One-Time Password (OTP) is: ${otp}

    This OTP is valid for 10 minutes.

    If you did not request this, please ignore this email.
      `,
    });

    if (otpSent.rejected.length > 0 || !otpSent.accepted.includes(email)) {
      throw new ApiError(500, "Email could not be delivered");
    }

    return { email };
  } catch (error) {
    await deleteOtp(`email:${email}`);

    console.error("Send email OTP error:", error);

    if (error instanceof ApiError) {
      throw error;
    }

    throw new ApiError(500, "Could not send the verification code.");
  }
};

export const verifyEmailOtp = async (email: string, otp: string) => {
  const storedOtp = await getOtp(`email:${email}`);

  if (!storedOtp || storedOtp !== otp) {
    throw new ApiError(400, "Invalid or expired OTP!");
  }

  await deleteOtp(`email:${email}`);

  const result = await User.findOneAndUpdate(
    { email },
    { isEmailVerified: true },
    { new: true },
  );

  return result;
};

export const sendPhoneOtp = async (token: string) => {};

export const verifyPhoneOtp = async (phone: string, otp: string) => {
  const user = await User.findOne({ phone });

  if (!user || user?.phoneOtp !== otp) {
    throw new ApiError(400, "Invalid OTP!");
  }
  if (!user?.otpExpiry || user?.otpExpiry < new Date()) {
    throw new ApiError(400, "OTP Expired!");
  }

  const result = await User.findOneAndUpdate(
    { _id: user._id },
    { isPhoneVerified: true, phoneOtp: null, otpExpiry: null },
    { new: true },
  );

  return result;
};

export const forgotPassword = async (id: string, data: any) => {};

export const resetPassword = async (id: string, data: any) => {};
