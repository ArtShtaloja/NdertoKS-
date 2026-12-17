import { Router } from "express";
import { budgetFacade } from "../../business/budget/index.js";
import { AuthService } from "../../business/shared/AuthService.js";
import { BudgetController } from "./BudgetController.js";
import { ExpenseController } from "./ExpenseController.js";
import { NotificationRepository } from "../../data/shared/NotificationRepository.js";
import { NotificationController } from "../shared/NotificationController.js";
import multer from "multer";
import { DocumentController } from "../shared/DocumentController.js";
import { LocalFileStorage } from "../../data/shared/LocalFileStorage.js";
import { projectsFacade } from "../../business/projects/index.js";
import { ValidationError } from "../../business/shared/ValidationError.js";
import type { NextFunction, Request, Response } from "express";

/** Routes under /api/budget. app.ts mounts this router; add the module's routes here. */
export const budgetRoutes = Router();
const auth = new AuthService();
const budgetController = new BudgetController(budgetFacade, auth);
const expenseController = new ExpenseController(budgetFacade, auth);
const notificationController = new NotificationController(new NotificationRepository(), auth);
const documentController = new DocumentController(new LocalFileStorage(), projectsFacade, auth);
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024, files: 1 } });
const uploadOne = (request: Request, response: Response, next: NextFunction): void => {
  upload.single("file")(request, response, (error: unknown) => {
    if (error instanceof multer.MulterError) {
      next(new ValidationError(error.code === "LIMIT_FILE_SIZE" ? "Upload a file smaller than 10 MB." : "Choose one file to upload."));
      return;
    }
    next(error);
  });
};

budgetRoutes.get("/notifications", notificationController.list);
budgetRoutes.post("/notifications/:notificationId/read", notificationController.markRead);
budgetRoutes.post("/documents", uploadOne, documentController.upload);
budgetRoutes.get("/documents/:documentId/content", documentController.download);

budgetRoutes.put("/phases/:phaseId/budget", budgetController.setPhaseBudget);
budgetRoutes.get("/phases/:phaseId/summary", budgetController.getPhaseCostSummary);
budgetRoutes.get("/projects/:projectId/summary", budgetController.getProjectBudgetSummary);
budgetRoutes.post("/phases/:phaseId/expenses", expenseController.record);
budgetRoutes.get("/projects/:projectId/expenses", expenseController.list);
budgetRoutes.post("/expenses/:expenseId/confirm", expenseController.confirm);
budgetRoutes.post("/expenses/:expenseId/dispute", expenseController.dispute);
budgetRoutes.put("/expenses/:expenseId", expenseController.correct);
