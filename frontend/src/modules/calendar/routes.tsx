import type { RouteObject } from "react-router-dom";
import { CalendarPage } from "./CalendarPage";

export const calendarRoutes: RouteObject[] = [
  { path: "calendar", element: <CalendarPage /> },
];
