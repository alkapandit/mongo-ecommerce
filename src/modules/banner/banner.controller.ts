import { Request, Response } from "express";
import { asyncHandler } from "../../common/utils/asyncHandler.util";
import { sendResponse } from "../../common/utils/apiResponse.util";
import { HTTP_STATUS } from "../../constants/httpStatus.constant";
import * as BannerServices from "./banner.service";

export const getAllBannerList = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await BannerServices.getAllBannerList();
    sendResponse({
      res,
      data: result,
      success: true,
      statusCode: HTTP_STATUS.OK,
      message: "Cart fetched successfully.",
    });
  },
);

export const getBannerById = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await BannerServices.getBannerById(
      req?.params?.id as String,
    );
    sendResponse({
      res,
      data: result,
      success: true,
      statusCode: HTTP_STATUS.OK,
      message: "Cart fetched successfully.",
    });
  },
);

export const addNewBanner = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await BannerServices.addNewBanner();
    sendResponse({
      res,
      data: result,
      success: true,
      statusCode: HTTP_STATUS.OK,
      message: "Cart fetched successfully.",
    });
  },
);

export const updateBanner = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await BannerServices.updateBanner();
    sendResponse({
      res,
      data: result,
      success: true,
      statusCode: HTTP_STATUS.OK,
      message: "Cart fetched successfully.",
    });
  },
);

export const deleteBanner = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await BannerServices.deleteBanner();
    sendResponse({
      res,
      data: result,
      success: true,
      statusCode: HTTP_STATUS.OK,
      message: "Cart fetched successfully.",
    });
  },
);
