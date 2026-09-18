import { Request, Response } from "express";
import { HTTP_STATUS } from "../../constants/httpStatus.constant";
import { sendResponse } from "../../common/utils/apiResponse.util";
import { asyncHandler } from "../../common/utils/asyncHandler.util";

import * as OrderServices from "./order.service";

export const placeOrder = asyncHandler(async (req: Request, res: Response) => {
  const userId = (req as any).user.id;
  const result = await OrderServices.placeOrder(userId, req.body);
  sendResponse({
    res,
    data: result,
    success: true,
    statusCode: HTTP_STATUS.CREATED,
    message: "Order placed successfully.",
  });
});

export const getMyOrders = asyncHandler(async (req: Request, res: Response) => {
  const userId = (req as any).user.id;
  const result = await OrderServices.getMyOrders(userId, req.query as any);
  sendResponse({
    res,
    data: result,
    success: true,
    statusCode: HTTP_STATUS.OK,
    message: "Orders fetched successfully.",
  });
});

export const getOrderById = asyncHandler(
  async (req: Request, res: Response) => {
    const user = (req as any).user;
    const result = await OrderServices.getOrderById(
      req.params.id as string,
      user.id,
      user.role,
    );
    sendResponse({
      res,
      data: result,
      success: true,
      statusCode: HTTP_STATUS.OK,
      message: "Order fetched successfully.",
    });
  },
);

export const cancelOrder = asyncHandler(async (req: Request, res: Response) => {
  const userId = (req as any).user.id;
  const result = await OrderServices.cancelOrder(
    req.params.id as string,
    userId,
    req.body?.reason,
  );
  sendResponse({
    res,
    data: result,
    success: true,
    statusCode: HTTP_STATUS.OK,
    message: "Order cancelled successfully.",
  });
});

export const getSellerOrders = asyncHandler(
  async (req: Request, res: Response) => {
    const sellerId = (req as any).user.id;
    const result = await OrderServices.getSellerOrders(
      sellerId,
      req.query as any,
    );
    sendResponse({
      res,
      data: result,
      success: true,
      statusCode: HTTP_STATUS.OK,
      message: "Seller orders fetched successfully.",
    });
  },
);

export const updateOrderStatus = asyncHandler(
  async (req: Request, res: Response) => {
    const user = (req as any).user;
    const result = await OrderServices.updateOrderStatus(
      req.params.id as string,
      user.id,
      user.role,
      req.body.status,
    );
    sendResponse({
      res,
      data: result,
      success: true,
      statusCode: HTTP_STATUS.OK,
      message: "Order status updated successfully.",
    });
  },
);
