import type { RouteObject } from "react-router-dom";
import { TaskWorkspacePage } from "./TaskWorkspacePage";

export const tasksRoutes: RouteObject[] = [
  { path: "tasks", element: <TaskWorkspacePage /> },
];
