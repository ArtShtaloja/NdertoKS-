import { Router } from "express";
import { budgetFacade } from "../../business/budget/index.js";
import { AuthService } from "../../business/shared/AuthService.js";
import { BudgetController } from "./BudgetController.js";
import { ExpenseController } from "./ExpenseController.js";

/** Routes under /api/budget. app.ts mounts this router; add the module's routes here. */
export const budgetRoutes = Router();
const auth = new AuthService();
const budgetController = new BudgetController(budgetFacade, auth);
const expenseController = new ExpenseController(budgetFacade, auth);

budgetRoutes.put("/phases/:phaseId/budget", budgetController.setPhaseBudget);
budgetRoutes.get("/phases/:phaseId/summary", budgetController.getPhaseCostSummary);
budgetRoutes.get("/projects/:projectId/summary", budgetController.getProjectBudgetSummary);
budgetRoutes.post("/phases/:phaseId/expenses", expenseController.record);
budgetRoutes.get("/projects/:projectId/expenses", expenseController.list);
budgetRoutes.post("/expenses/:expenseId/confirm", expenseController.confirm);
budgetRoutes.post("/expenses/:expenseId/dispute", expenseController.dispute);
budgetRoutes.put("/expenses/:expenseId", expenseController.correct);
