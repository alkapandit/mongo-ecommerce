import { Router } from "express";
import * as DiscountController from "./discount.controller";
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
  applyDiscountValidationSchema,
  createDiscountValidationSchema,
  discountListQueryValidationSchema,
  updateDiscountValidationSchema,
} from "./discount.validation";

const router = Router();

// Buyer: check a coupon against their own cart. Declared before "/:id" so
// "apply" is never swallowed as an :id param.
router.post(
  "/apply",
  verifyJWT,
  validateBody(applyDiscountValidationSchema),
  DiscountController.applyDiscount,
);

// Admin-only management: coupon codes/limits are store-wide config, not
// something a seller owns.
router.get(
  "/",
  verifyJWT,
  requireRole("ADMIN"),
  validateQuery(discountListQueryValidationSchema),
  DiscountController.getAllDiscounts,
);
router.post(
  "/create",
  verifyJWT,
  requireRole("ADMIN"),
  validateBody(createDiscountValidationSchema),
  DiscountController.createDiscount,
);
router.put(
  "/update",
  verifyJWT,
  requireRole("ADMIN"),
  validateBody(updateDiscountValidationSchema),
  DiscountController.updateDiscount,
);
router.get(
  "/:id",
  verifyJWT,
  requireRole("ADMIN"),
  validateParam,
  DiscountController.getDiscountById,
);
router.delete(
  "/:id",
  verifyJWT,
  requireRole("ADMIN"),
  validateParam,
  DiscountController.deleteDiscount,
);

export default router;
