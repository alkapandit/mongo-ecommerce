import { Router } from "express";
import * as OrderController from "./order.controller";
import {
  verifyJWT,
  requireRole,
} from "../../common/middlewares/auth.middleware";
import {
  validateBody,
  validateParam,
  validateQuery,
} from "../../common/middlewares/validation.middleware";
import {
  placeOrderValidationSchema,
  orderListQueryValidationSchema,
  updateOrderStatusValidationSchema,
  cancelOrderValidationSchema,
} from "./order.validation";

const router = Router();

// Buyer
router.post(
  "/",
  verifyJWT,
  validateBody(placeOrderValidationSchema),
  OrderController.placeOrder,
);
router.get(
  "/",
  verifyJWT,
  validateQuery(orderListQueryValidationSchema),
  OrderController.getMyOrders,
);

// Seller: must be declared before "/:id" or "seller" is treated as an id.
router.get(
  "/seller",
  verifyJWT,
  requireRole("SELLER", "BOTH", "ADMIN"),
  validateQuery(orderListQueryValidationSchema),
  OrderController.getSellerOrders,
);

router.get("/:id", verifyJWT, validateParam, OrderController.getOrderById);

router.patch(
  "/:id/cancel",
  verifyJWT,
  validateParam,
  validateBody(cancelOrderValidationSchema),
  OrderController.cancelOrder,
);

router.patch(
  "/:id/status",
  verifyJWT,
  requireRole("SELLER", "BOTH", "ADMIN"),
  validateParam,
  validateBody(updateOrderStatusValidationSchema),
  OrderController.updateOrderStatus,
);

export default router;
