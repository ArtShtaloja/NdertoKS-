import type { Invitation, IProjectsFacade, Project, ProjectMember, ProjectRole } from "./IProjectsFacade.js";
import type { ProjectService } from "./ProjectService.js";

/** Public entry point for the projects module. It delegates every operation to ProjectService. */
export class ProjectsFacade implements IProjectsFacade {
  public constructor(private readonly service: ProjectService) {}

  public canCreateProject(userId: number): Promise<boolean> { return this.service.canCreateProject(userId); }

  public createProject(actorId: number, name: string, address: string, municipality: string, plannedEndDate: string): Promise<Project> {
    return this.service.createProject(actorId, name, address, municipality, plannedEndDate);
  }

  public inviteMember(actorId: number, projectId: number, email: string, role: ProjectRole, companyMemberId?: number): Promise<Invitation> {
    return this.service.inviteMember(actorId, projectId, email, role, companyMemberId);
  }

  public assignWorkerToCompany(actorId: number, projectId: number, workerMemberId: number, companyMemberId: number): Promise<void> {
    return this.service.assignWorkerToCompany(actorId, projectId, workerMemberId, companyMemberId);
  }

  public acceptInvitation(actorId: number, invitationId: number): Promise<ProjectMember> {
    return this.service.acceptInvitation(actorId, invitationId);
  }

  public revokeInvitation(actorId: number, invitationId: number): Promise<void> {
    return this.service.revokeInvitation(actorId, invitationId);
  }

  public removeMember(actorId: number, projectId: number, memberId: number): Promise<void> {
    return this.service.removeMember(actorId, projectId, memberId);
  }

  public listMyProjects(userId: number): Promise<Project[]> {
    return this.service.listMyProjects(userId);
  }

  public listMyInvitations(userId: number): Promise<Invitation[]> {
    return this.service.listMyInvitations(userId);
  }

  public listProjectMembers(actorId: number, projectId: number): Promise<ProjectMember[]> {
    return this.service.listProjectMembers(actorId, projectId);
  }

  public assertProjectRole(projectId: number, userId: number, roles: readonly ProjectRole[]): Promise<void> {
    return this.service.assertProjectRole(projectId, userId, roles);
  }
}
