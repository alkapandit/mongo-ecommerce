import { Router } from "express";
import {
  validateBody,
  validateParam,
} from "../../common/middlewares/validation.middleware";
import * as ProductController from "./product.controller";
import {
  addProductValidationSchema,
  deleteProductValidationSchema,
  updateProductValidationSchema,
} from "./product.validation";
import { verifyJWT } from "../../common/middlewares/auth.middleware";

const router = Router();

// Public: anyone can browse the catalog without an account, same as any
// storefront. Only the mutation routes below require auth.
router.get("/", ProductController.getAllProducts);
router.get("/:id", validateParam, ProductController.getProductById);
router.post(
  "/add",
  verifyJWT,
  validateBody(addProductValidationSchema),
  ProductController.addProducts,
);
router.put(
  "/update",
  verifyJWT,
  validateBody(updateProductValidationSchema),
  ProductController.updateProduct,
);
router.delete(
  "/delete",
  verifyJWT,
  validateBody(deleteProductValidationSchema),
  ProductController.deleteProduct,
);

export default router;
