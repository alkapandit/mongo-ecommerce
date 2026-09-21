import { Request, Response } from "express";
import { asyncHandler } from "../../common/utils/asyncHandler.util";
import { sendResponse } from "../../common/utils/apiResponse.util";
import { HTTP_STATUS } from "../../constants/httpStatus.constant";
import * as BannerServices from "./banner.service";

export const getAllBannerList = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await BannerServices.getAllBannerList(req.query as any);
    sendResponse({
      res,
      data: result,
      success: true,
      statusCode: HTTP_STATUS.OK,
      message: "Banners fetched successfully.",
    });
  },
);

export const getBannerById = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await BannerServices.getBannerById(
      req?.params?.id as string,
    );
    sendResponse({
      res,
      data: result,
      success: true,
      statusCode: HTTP_STATUS.OK,
      message: "Banner fetched successfully.",
    });
  },
);

export const addNewBanner = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await BannerServices.addNewBanner(req.body);
    sendResponse({
      res,
      data: result,
      success: true,
      statusCode: HTTP_STATUS.CREATED,
      message: "Banner created successfully.",
    });
  },
);

export const updateBanner = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await BannerServices.updateBanner(req.body);
    sendResponse({
      res,
      data: result,
      success: true,
      statusCode: HTTP_STATUS.OK,
      message: "Banner updated successfully.",
    });
  },
);

export const deleteBanner = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await BannerServices.deleteBanner(
      req?.params?.id as string,
    );
    sendResponse({
      res,
      data: result,
      success: true,
      statusCode: HTTP_STATUS.OK,
      message: "Banner deleted successfully.",
    });
  },
);
