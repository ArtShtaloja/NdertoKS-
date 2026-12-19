/** Project roles defined by SAD §4.2 and DDD §1.1. */
export type ProjectRole = "OWNER" | "COMPANY" | "ARCHITECT" | "WORKER";

/** Active project membership states. */
export type MembershipStatus = "ACTIVE" | "REMOVED";

/** Invitation lifecycle states. */
export type InvitationStatus = "INVITED" | "REVOKED";

/** Public project data returned by the ProjectsFacade. Dates use ISO strings. */
export interface Project {
  readonly id: number;
  readonly name: string;
  readonly address: string;
  readonly municipality: string;
  readonly startDate: string;
  readonly plannedEndDate: string;
}

/** Public membership data returned by the ProjectsFacade. */
export interface ProjectMember {
  readonly id: number;
  readonly projectId: number;
  readonly userId: number;
  readonly name: string;
  readonly role: ProjectRole;
  readonly status: MembershipStatus;
  readonly joinedAt: string;
  /** COMPANY membership that sponsors a WORKER in this project. */
  readonly companyMemberId: number | null;
}

/** Public invitation data returned by the ProjectsFacade. */
export interface Invitation {
  readonly id: number;
  readonly projectId: number;
  readonly inviteeId: number;
  readonly role: ProjectRole;
  readonly companyMemberId: number | null;
  readonly status: InvitationStatus;
  readonly createdAt: string;
  readonly acceptedAt: string | null;
}

/** The only interface other modules may use to access the projects module. */
export interface IProjectsFacade {
  canCreateProject(userId: number): Promise<boolean>;
  createProject(
    actorId: number,
    name: string,
    address: string,
    municipality: string,
    plannedEndDate: string,
  ): Promise<Project>;

  inviteMember(
    actorId: number,
    projectId: number,
    email: string,
    role: ProjectRole,
    companyMemberId?: number,
  ): Promise<Invitation>;

  assignWorkerToCompany(actorId: number, projectId: number, workerMemberId: number, companyMemberId: number): Promise<void>;

  acceptInvitation(actorId: number, invitationId: number): Promise<ProjectMember>;

  revokeInvitation(actorId: number, invitationId: number): Promise<void>;

  removeMember(actorId: number, projectId: number, memberId: number): Promise<void>;

  listMyProjects(userId: number): Promise<Project[]>;

  listMyInvitations(userId: number): Promise<Invitation[]>;

  listProjectMembers(actorId: number, projectId: number): Promise<ProjectMember[]>;

  assertProjectRole(
    projectId: number,
    userId: number,
    roles: readonly ProjectRole[],
  ): Promise<void>;
}
