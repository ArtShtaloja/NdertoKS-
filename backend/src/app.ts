import cors from "cors";
import express from "express";
import { registerEventHandlers as registerBudgetHandlers } from "./business/budget/index.js";
import { registerEventHandlers as registerPhasesHandlers } from "./business/phases/index.js";
import { registerEventHandlers as registerProjectsHandlers } from "./business/projects/index.js";
import { EventBus } from "./business/shared/EventBus.js";
import { registerEventHandlers as registerTasksHandlers } from "./business/tasks/index.js";
import { budgetRoutes } from "./presentation/budget/routes.js";
import { phasesRoutes } from "./presentation/phases/routes.js";
import { projectsRoutes } from "./presentation/projects/routes.js";
import { authRoutes } from "./presentation/shared/authRoutes.js";
import { errorHandler, notFoundHandler } from "./presentation/shared/errorHandler.js";
import { tasksRoutes } from "./presentation/tasks/routes.js";
import { dashboardRoutes } from "./presentation/dashboard/routes.js";

export const app = express();

app.use(cors({ origin: process.env.CLIENT_ORIGIN ?? "http://127.0.0.1:5173" }));
app.use(express.json({ limit: "32kb" }));

app.get("/api/health", (_request, response) => {
  response.json({ status: "ok" });
});
app.use("/api/auth", authRoutes);
app.use("/api/projects", projectsRoutes);
app.use("/api/phases", phasesRoutes);
app.use("/api/budget", budgetRoutes);
app.use("/api/tasks", tasksRoutes);
app.use("/api/dashboard", dashboardRoutes);

app.use("/api", notFoundHandler);
app.use(errorHandler);

// Each module subscribes its event handlers once, on the one shared EventBus (DDD §4.5).
const bus = EventBus.getInstance();
registerProjectsHandlers(bus);
registerPhasesHandlers(bus);
registerBudgetHandlers(bus);
registerTasksHandlers(bus);
