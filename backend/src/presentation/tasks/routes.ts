import { Router } from "express";
import { tasksFacade } from "../../business/tasks/index.js";
import { AuthService } from "../../business/shared/AuthService.js";
import { TaskController } from "./TaskController.js";

/** Routes under /api/tasks. app.ts mounts this router; add the module's routes here. */
export const tasksRoutes = Router();
const controller = new TaskController(tasksFacade, new AuthService());

tasksRoutes.get("/mine", controller.getMyTasks);
tasksRoutes.get("/summary", controller.getPhaseSummary);
tasksRoutes.get("/", controller.getPhaseTasks);
tasksRoutes.post("/", controller.create);
tasksRoutes.post("/:taskId/assign", controller.assign);
tasksRoutes.post("/:taskId/status", controller.updateStatus);
