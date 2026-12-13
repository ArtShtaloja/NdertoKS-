import type { RouteObject } from "react-router-dom";
import { ModulePreviewPage } from "../../shared/pages/ModulePreviewPage";

export const projectsRoutes: RouteObject[] = [
  { path: "projects", element: <ModulePreviewPage moduleKey="projects" /> },
];
