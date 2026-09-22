import { Router } from "express";
import * as WishlistController from "./wishlist.controller";
import { verifyJWT } from "../../common/middlewares/auth.middleware";
import {
  validateBody,
  validateParam,
} from "../../common/middlewares/validation.middleware";
import { addWishlistItemValidationSchema } from "./wishlist.validation";

const router = Router();

router.get("/", verifyJWT, WishlistController.getWishlist);
router.post(
  "/add",
  verifyJWT,
  validateBody(addWishlistItemValidationSchema),
  WishlistController.addWishlistItem,
);
router.delete(
  "/:productId",
  verifyJWT,
  validateParam,
  WishlistController.removeWishlistItem,
);

export default router;
