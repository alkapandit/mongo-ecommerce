import { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
import { ApiError } from "../utils/apiError.util";
import { HTTP_STATUS } from "../../constants/httpStatus.constant";

export const errorHandler = (
  err: Error | ApiError,
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  let statusCode: number = HTTP_STATUS.INTERNAL_SERVER_ERROR;
  let message: string = "Something went wrong!";
  let errors: unknown;

  if (err instanceof ApiError) {
    statusCode = err.statusCode;
    message = err.message;
    errors = err.errors;
  } else if (err instanceof mongoose.Error.ValidationError) {
    statusCode = HTTP_STATUS.BAD_REQUEST;
    message = Object.values(err.errors)
      .map((e) => e.message)
      .join(", ");
  } else if (err instanceof mongoose.Error.CastError) {
    statusCode = HTTP_STATUS.BAD_REQUEST;
    message = `Invalid value for field "${err.path}"`;
  } else if ((err as any)?.code === 11000) {
    statusCode = HTTP_STATUS.CONFLICT;
    const field = Object.keys((err as any).keyValue ?? {})[0];
    message = field ? `${field} already exists` : "Duplicate value";
  }

  res.status(statusCode).json({
    success: false,
    statusCode,
    message,
    errors,
  });
};
