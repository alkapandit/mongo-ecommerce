import { Request, Response } from "express";
import { asyncHandler } from "../../common/utils/asyncHandler.util";
import { sendResponse } from "../../common/utils/apiResponse.util";
import { HTTP_STATUS } from "../../constants/httpStatus.constant";
import * as WishlistServices from "./wishlist.service";

export const getWishlist = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = (req as any).user.id;
    const result = await WishlistServices.getWishlist(userId);
    sendResponse({
      res,
      data: result,
      success: true,
      statusCode: HTTP_STATUS.OK,
      message: "Wishlist fetched successfully.",
    });
  },
);

export const addWishlistItem = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = (req as any).user.id;
    const result = await WishlistServices.addWishlistItem(userId, req.body);
    sendResponse({
      res,
      data: result,
      success: true,
      statusCode: HTTP_STATUS.CREATED,
      message: "Product added to wishlist.",
    });
  },
);

export const removeWishlistItem = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = (req as any).user.id;
    const result = await WishlistServices.removeWishlistItem(
      userId,
      req.params.productId as string,
    );
    sendResponse({
      res,
      data: result,
      success: true,
      statusCode: HTTP_STATUS.OK,
      message: "Product removed from wishlist.",
    });
  },
);
