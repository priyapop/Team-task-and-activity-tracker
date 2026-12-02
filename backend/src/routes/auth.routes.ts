import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware";
import * as authController from "../controllers/auth.controller"
import { validateBody } from "../middleware/validate.middleware";
import { loginSchema, registerSchema } from "../validators/auth.validators";

const router = Router();

router.post('/register',validateBody(registerSchema),authController.registerController)
router.post('/login', validateBody(loginSchema), authController.loginController);
router.get('/me',requireAuth,authController.getCurrentUser)

export default router;