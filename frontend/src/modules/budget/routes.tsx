import type { RouteObject } from "react-router-dom";
import { ModulePreviewPage } from "../../shared/pages/ModulePreviewPage";

export const budgetRoutes: RouteObject[] = [
  { path: "budget", element: <ModulePreviewPage moduleKey="budget" /> },
];
