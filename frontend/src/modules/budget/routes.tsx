import type { RouteObject } from "react-router-dom";
import { BudgetPage } from "./BudgetPage";

export const budgetRoutes: RouteObject[] = [
  { path: "budget", element: <BudgetPage /> },
];
