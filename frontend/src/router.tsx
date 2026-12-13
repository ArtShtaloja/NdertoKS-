import { createBrowserRouter } from "react-router-dom";
import { AppShell } from "./shared/components/AppShell";
import { DashboardPage } from "./shared/pages/DashboardPage";
import { projectsRoutes } from "./modules/projects/routes";
import { phasesRoutes } from "./modules/phases/routes";
import { budgetRoutes } from "./modules/budget/routes";
import { tasksRoutes } from "./modules/tasks/routes";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <AppShell />,
    children: [
      { index: true, element: <DashboardPage /> },
      ...projectsRoutes,
      ...phasesRoutes,
      ...budgetRoutes,
      ...tasksRoutes,
    ],
  },
]);
