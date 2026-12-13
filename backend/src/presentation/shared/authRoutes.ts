import { Router } from "express";
import { AuthController } from "./AuthController.js";

const authRoutes = Router();
const controller = new AuthController();

authRoutes.post("/register", controller.register);
authRoutes.post("/login", controller.login);

export { authRoutes };
