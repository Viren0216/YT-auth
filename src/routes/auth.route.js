import {Router} from "express";
import * as authController from "../controllers/auth.controller.js";

const authRouter = Router();

// POST /api/auth/register

authRouter.post("/register", authController.register);

// POST /api/auth/login
authRouter.post("/login", authController.login);

// GET /api/auth/getme

authRouter.get("/getme", authController.getMe);

// GET /api/auth/refresh-token

authRouter.get("/refresh-token", authController.refreshToken);

// POST /api/auth/logout
authRouter.post("/logout", authController.logout);

// POST /api/auth/logoutAll
authRouter.post("/logoutAll", authController.logoutAll);

/** 
 * GET /api/auth/verify-email
 */
authRouter.get("/verify-email", authController.verifyEmail)

export default authRouter;

