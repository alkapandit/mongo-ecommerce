import { Router } from "express";
import { validateBody } from "../../common/middlewares/validation.middleware";

import * as UserController from "./user.controller";
import { verifyJWT } from "../../common/middlewares/auth.middleware";
import { updateProfileValidationSchema } from "./user.validation";

const router = Router();

router.get("/profile", verifyJWT, UserController.getProfile);
router.put(
  "/update",
  verifyJWT,
  validateBody(updateProfileValidationSchema),
  UserController.updateProfile,
);

export default router;
