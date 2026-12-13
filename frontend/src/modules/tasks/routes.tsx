import type { RouteObject } from "react-router-dom";
import { ModulePreviewPage } from "../../shared/pages/ModulePreviewPage";

export const tasksRoutes: RouteObject[] = [
  { path: "tasks", element: <ModulePreviewPage moduleKey="tasks" /> },
];
