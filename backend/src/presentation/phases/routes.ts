import { Router } from "express";
import { phasesFacade } from "../../business/phases/index.js";
import { AuthService } from "../../business/shared/AuthService.js";
import { PhaseController } from "./PhaseController.js";

/** Routes under /api/phases (DDD §1.2 I). app.ts mounts this router. */
export const phasesRoutes = Router();
const controller = new PhaseController(phasesFacade, new AuthService());

phasesRoutes.get("/", controller.getOverview);
phasesRoutes.post("/", controller.create);
phasesRoutes.get("/:phaseId", controller.getDetail);
phasesRoutes.post("/:phaseId/start", controller.start);
phasesRoutes.post("/:phaseId/reports", controller.addReport);
phasesRoutes.post("/:phaseId/submit", controller.submit);
phasesRoutes.post("/:phaseId/approve", controller.approve);
phasesRoutes.post("/:phaseId/request-correction", controller.requestCorrection);
