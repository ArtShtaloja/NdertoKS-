import { Router } from "express";
import { DashboardService } from "../../business/dashboard/DashboardService.js";
import { AuthService } from "../../business/shared/AuthService.js";
import { TaskDashboardRepository } from "../../data/tasks/TaskDashboardRepository.js";
import { DashboardController } from "./DashboardController.js";

export const dashboardRoutes = Router();
const controller = new DashboardController(new DashboardService(new TaskDashboardRepository()), new AuthService());

dashboardRoutes.get("/projects", controller.listProjects);
dashboardRoutes.get("/", controller.getProject);
