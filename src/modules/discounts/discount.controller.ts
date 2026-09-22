import { Request, Response } from "express";
import { asyncHandler } from "../../common/utils/asyncHandler.util";
import { sendResponse } from "../../common/utils/apiResponse.util";
import { HTTP_STATUS } from "../../constants/httpStatus.constant";
import * as DiscountServices from "./discount.service";

export const getAllDiscounts = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await DiscountServices.getAllDiscounts(req.query as any);
    sendResponse({
      res,
      data: result,
      success: true,
      statusCode: HTTP_STATUS.OK,
      message: "Discounts fetched successfully.",
    });
  },
);

export const getDiscountById = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await DiscountServices.getDiscountById(
      req?.params?.id as string,
    );
    sendResponse({
      res,
      data: result,
      success: true,
      statusCode: HTTP_STATUS.OK,
      message: "Discount fetched successfully.",
    });
  },
);

export const createDiscount = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await DiscountServices.createDiscount(req.body);
    sendResponse({
      res,
      data: result,
      success: true,
      statusCode: HTTP_STATUS.CREATED,
      message: "Discount created successfully.",
    });
  },
);

export const updateDiscount = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await DiscountServices.updateDiscount(req.body);
    sendResponse({
      res,
      data: result,
      success: true,
      statusCode: HTTP_STATUS.OK,
      message: "Discount updated successfully.",
    });
  },
);

export const deleteDiscount = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await DiscountServices.deleteDiscount(
      req?.params?.id as string,
    );
    sendResponse({
      res,
      data: result,
      success: true,
      statusCode: HTTP_STATUS.OK,
      message: "Discount deleted successfully.",
    });
  },
);

export const applyDiscount = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = (req as any).user.id;
    const result = await DiscountServices.applyDiscount(userId, req.body);
    sendResponse({
      res,
      data: result,
      success: true,
      statusCode: HTTP_STATUS.OK,
      message: "Coupon applied successfully.",
    });
  },
);
