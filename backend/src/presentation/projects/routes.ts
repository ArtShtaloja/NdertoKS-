import { Router } from "express";
import { projectsFacade } from "../../business/projects/index.js";
import { AuthService } from "../../business/shared/AuthService.js";
import { ProjectController } from "./ProjectController.js";

/** Routes under /api/projects. app.ts mounts this router; add the module's routes here. */
export const projectsRoutes = Router();
const controller = new ProjectController(projectsFacade, new AuthService());

projectsRoutes.get("/invitations", controller.listMyInvitations);
projectsRoutes.get("/capabilities", controller.capabilities);
projectsRoutes.post("/invitations/:invitationId/accept", controller.accept);
projectsRoutes.post("/invitations/:invitationId/revoke", controller.revoke);
projectsRoutes.get("/", controller.listMyProjects);
projectsRoutes.post("/", controller.create);
projectsRoutes.get("/:projectId/members", controller.listMembers);
projectsRoutes.post("/:projectId/invitations", controller.invite);
projectsRoutes.delete("/:projectId/members/:memberId", controller.remove);
projectsRoutes.put("/:projectId/members/:memberId/company", controller.assignWorkerToCompany);
