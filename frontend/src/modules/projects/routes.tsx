import type { RouteObject } from "react-router-dom";
import { ProjectsPage } from "./ProjectsPage";
import { ProjectMembersPage } from "./ProjectMembersPage";

export const projectsRoutes: RouteObject[] = [
  { path: "projects", element: <ProjectsPage /> },
  { path: "projects/:projectId", element: <ProjectMembersPage /> },
];
