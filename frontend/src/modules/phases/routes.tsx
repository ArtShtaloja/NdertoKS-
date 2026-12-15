import type { RouteObject } from "react-router-dom";
import { PhaseDetailPage } from "./PhaseDetailPage";
import { ProjectPhasesPage } from "./ProjectPhasesPage";

export const phasesRoutes: RouteObject[] = [
  { path: "phases", element: <ProjectPhasesPage /> },
  { path: "phases/:phaseId", element: <PhaseDetailPage /> },
];
