import type {
  Invitation,
  IProjectsFacade,
  Project,
  ProjectMember,
  ProjectRole,
} from "../../projects/IProjectsFacade.js";

/**
 * TEMPORARY stand-in for D's ProjectsFacade, so the phases module runs before D's implementation is
 * ready (DDD §4.2). It lets every user through `assertProjectRole`, so until it is replaced in
 * index.ts there is no role check at all. Delete it when business/projects/index.ts exports projectsFacade.
 */
export class ProjectsFacadeStub implements IProjectsFacade {
  public assertProjectRole(_projectId: number, _userId: number, _roles: readonly ProjectRole[]): void {}

  public createProject(): Promise<Project> {
    return this.notAvailable();
  }

  public inviteMember(): Promise<Invitation> {
    return this.notAvailable();
  }

  public acceptInvitation(): Promise<ProjectMember> {
    return this.notAvailable();
  }

  public revokeInvitation(): Promise<void> {
    return this.notAvailable();
  }

  public removeMember(): Promise<void> {
    return this.notAvailable();
  }

  public listMyProjects(): Promise<Project[]> {
    return this.notAvailable();
  }

  public listMyInvitations(): Promise<Invitation[]> {
    return this.notAvailable();
  }

  public listProjectMembers(): Promise<ProjectMember[]> {
    return this.notAvailable();
  }

  private notAvailable(): never {
    throw new Error("ProjectsFacadeStub: the phases module uses only assertProjectRole.");
  }
}
