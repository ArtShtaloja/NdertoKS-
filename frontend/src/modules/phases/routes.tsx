import type { RouteObject } from "react-router-dom";
import { ModulePreviewPage } from "../../shared/pages/ModulePreviewPage";

export const phasesRoutes: RouteObject[] = [
  { path: "phases", element: <ModulePreviewPage moduleKey="phases" /> },
];
