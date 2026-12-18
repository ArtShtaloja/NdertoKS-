import { createBrowserRouter, Navigate, Outlet } from "react-router-dom";
import { AppShell } from "./shared/components/AppShell";
import { DashboardPage } from "./shared/pages/DashboardPage";
import { projectsRoutes } from "./modules/projects/routes";
import { phasesRoutes } from "./modules/phases/routes";
import { budgetRoutes } from "./modules/budget/routes";
import { tasksRoutes } from "./modules/tasks/routes";
import { calendarRoutes } from "./modules/calendar/routes";
import { AuthPage } from "./shared/pages/AuthPage";
import { SettingsPage } from "./shared/pages/SettingsPage";

function RequireAuth() {
  return localStorage.getItem("ndertoks_token") ? <Outlet /> : <Navigate to="/login" replace />;
}

export const router = createBrowserRouter([
  { path: "/login", element: <AuthPage /> },
  { path: "/signup", element: <AuthPage /> },
  {
    element: <RequireAuth />,
    children: [{
      path: "/",
      element: <AppShell />,
      children: [
        { index: true, element: <DashboardPage /> },
        { path: "settings", element: <SettingsPage /> },
        ...projectsRoutes,
        ...phasesRoutes,
        ...budgetRoutes,
        ...tasksRoutes,
        ...calendarRoutes,
      ],
    }],
  },
]);
