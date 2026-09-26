import { Router } from "express";
import * as CategoryController from "./category.controller";
import {
  validateBody,
  validateParam,
} from "../../common/middlewares/validation.middleware";
import {
  createCategoryValidationSchema,
  updateCategoryValidationSchema,
} from "./category.validation";
import { verifyJWT } from "../../common/middlewares/auth.middleware";

const router = Router();

// Public: the category list drives site navigation for every visitor,
// logged in or not.
router.get("/", CategoryController.getAllCategories);
router.post(
  "/create",
  verifyJWT,
  validateBody(createCategoryValidationSchema),
  CategoryController.createCategory,
);
router.put(
  "/update",
  verifyJWT,
  validateBody(updateCategoryValidationSchema),
  CategoryController.updateCategory,
);
router.get("/:id", validateParam, CategoryController.getCategoryById);
router.delete(
  "/:id",
  verifyJWT,
  validateParam,
  CategoryController.deleteCategoryById,
);

export default router;
