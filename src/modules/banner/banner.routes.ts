import { Router } from "express";
import * as BannerController from "./banner.controller";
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
  bannerListQueryValidationSchema,
  createBannerValidationSchema,
  updateBannerValidationSchema,
} from "./banner.validation";

const router = Router();

// Public: banners are shown to every visitor, including guests.
router.get(
  "/",
  validateQuery(bannerListQueryValidationSchema),
  BannerController.getAllBannerList,
);
router.get("/:id", validateParam, BannerController.getBannerById);

// Admin-only management: banners are site-wide marketing content, not
// something a seller owns, so this is gated to ADMIN rather than reusing
// the SELLER/BOTH/ADMIN pattern used for order management.
router.post(
  "/add",
  verifyJWT,
  requireRole("ADMIN"),
  validateBody(createBannerValidationSchema),
  BannerController.addNewBanner,
);
router.put(
  "/update",
  verifyJWT,
  requireRole("ADMIN"),
  validateBody(updateBannerValidationSchema),
  BannerController.updateBanner,
);
router.delete(
  "/:id",
  verifyJWT,
  requireRole("ADMIN"),
  validateParam,
  BannerController.deleteBanner,
);

export default router;
