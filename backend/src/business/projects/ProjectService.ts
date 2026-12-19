import type { InvitationRecord } from "../../data/projects/InvitationRecord.js";
import type { InvitationRepository } from "../../data/projects/InvitationRepository.js";
import type { ProjectMemberRecord } from "../../data/projects/ProjectMemberRecord.js";
import type { ProjectMemberRepository } from "../../data/projects/ProjectMemberRepository.js";
import type { ProjectRecord } from "../../data/projects/ProjectRecord.js";
import type { ProjectRepository } from "../../data/projects/ProjectRepository.js";
import { ConflictError } from "../shared/ConflictError.js";
import type { EventBus } from "../shared/EventBus.js";
import { ForbiddenError } from "../shared/ForbiddenError.js";
import { NotFoundError } from "../shared/NotFoundError.js";
import { ValidationError } from "../shared/ValidationError.js";
import type {
  Invitation,
  IProjectsFacade,
  MembershipStatus,
  Project,
  ProjectMember,
  ProjectRole,
} from "./IProjectsFacade.js";

/** The roles an invitation can give; the event catalog (DomainEvent.ts) uses the same three. */
type InvitableRole = Exclude<ProjectRole, "OWNER">;

const OWNER_INVITABLE_ROLES: readonly ProjectRole[] = ["COMPANY", "ARCHITECT", "WORKER"];
const ALL_ROLES: readonly ProjectRole[] = ["OWNER", ...OWNER_INVITABLE_ROLES];

/** Project and membership rules for the D module (SAD §4.2, DDD §2.2). */
export class ProjectService implements IProjectsFacade {
  public constructor(
    private readonly projects: ProjectRepository,
    private readonly members: ProjectMemberRepository,
    private readonly invitations: InvitationRepository,
    private readonly bus: EventBus,
  ) {}

  public async canCreateProject(userId: number): Promise<boolean> {
    const memberships = await this.members.findByUser(userId);
    if (memberships.some((member) => member.role === "OWNER" && member.status === "ACTIVE")) return true;
    if (memberships.length > 0) return false;
    return !(await this.invitations.hasPendingForInvitee(userId));
  }

  public async createProject(
    actorId: number,
    name: string,
    address: string,
    municipality: string,
    plannedEndDate: string,
  ): Promise<Project> {
    if (!(await this.canCreateProject(actorId))) throw new ForbiddenError();
    const cleanName = name.trim();
    const cleanAddress = address.trim();
    const cleanMunicipality = municipality.trim();
    // Today's date on the server's local clock; toISOString() alone would give the UTC date.
    const now = new Date();
    const startDate = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    if (!cleanName || !cleanAddress || !cleanMunicipality) {
      throw new ValidationError("Project name, address, and municipality are required.");
    }
    if (!isDate(plannedEndDate) || plannedEndDate < startDate) {
      throw new ValidationError("The planned end date must be today or later and use YYYY-MM-DD.");
    }

    const project = await this.projects.insert({
      name: cleanName,
      address: cleanAddress,
      municipality: cleanMunicipality,
      startDate,
      plannedEndDate,
    });
    await this.members.insert({
      projectId: project.id,
      userId: actorId,
      role: "OWNER",
      status: "ACTIVE",
      companyMemberId: null,
    });
    return toProject(project);
  }

  public async inviteMember(
    actorId: number,
    projectId: number,
    email: string,
    role: ProjectRole,
    companyMemberId?: number,
  ): Promise<Invitation> {
    const actor = await this.requireActiveMember(projectId, actorId);
    if (!email.trim()) throw new ValidationError("An email address is required.");
    let sponsoringCompanyId: number | null = null;
    if (actor.role === "OWNER") {
      if (!OWNER_INVITABLE_ROLES.includes(role)) throw new ValidationError("That role cannot be assigned by invitation.");
      if (role === "WORKER") {
        if (companyMemberId === undefined) throw new ValidationError("Choose the company responsible for this worker.");
        const company = await this.members.findByProjectAndId(projectId, companyMemberId);
        if (!company || company.role !== "COMPANY" || company.status !== "ACTIVE") throw new ValidationError("Choose an active company in this project.");
        sponsoringCompanyId = company.id;
      } else if (companyMemberId !== undefined) throw new ValidationError("Only workers can be assigned to a company.");
    } else if (actor.role === "COMPANY" && role === "WORKER") {
      if (companyMemberId !== undefined && companyMemberId !== actor.id) throw new ForbiddenError();
      sponsoringCompanyId = actor.id;
    } else {
      throw new ForbiddenError();
    }

    const inviteeId = await this.invitations.findInviteeIdByEmail(email);
    if (inviteeId === null) throw new NotFoundError("No user has that email address.");

    const existingMember = await this.members.findActiveByUserAndProject(projectId, inviteeId);
    if (existingMember) throw new ConflictError("That user is already an active project member.");

    const invitation = await this.invitations.insert({
      projectId,
      inviteeId,
      role,
      status: "INVITED",
      companyMemberId: sponsoringCompanyId,
    });
    await this.bus.publish({
      type: "ProjectInvitationCreated",
      projectId,
      invitationId: invitation.id,
      inviteeId,
      role: role as InvitableRole,
    });
    return toInvitation(invitation);
  }

  public async assignWorkerToCompany(actorId: number, projectId: number, workerMemberId: number, companyMemberId: number): Promise<void> {
    await this.assertOwner(projectId, actorId);
    const worker = await this.members.findByProjectAndId(projectId, workerMemberId);
    const company = await this.members.findByProjectAndId(projectId, companyMemberId);
    if (!worker || worker.role !== "WORKER" || worker.status !== "ACTIVE") throw new NotFoundError("The active worker does not exist in this project.");
    if (!company || company.role !== "COMPANY" || company.status !== "ACTIVE") throw new ValidationError("Choose an active company in this project.");
    if (worker.companyMemberId === companyMemberId) return;
    if (!(await this.members.assignWorkerToCompany(workerMemberId, companyMemberId))) throw new ConflictError("The worker or company membership changed.");
    await this.bus.publish({ type: "ProjectWorkerCompanyChanged", projectId, workerId: worker.userId, fromCompanyMemberId: worker.companyMemberId, toCompanyMemberId: companyMemberId });
  }

  public async acceptInvitation(actorId: number, invitationId: number): Promise<ProjectMember> {
    const invitation = await this.invitations.findById(invitationId);
    if (!invitation) throw new NotFoundError("The invitation does not exist.");
    if (invitation.inviteeId !== actorId) throw new ForbiddenError();
    if (invitation.status !== "INVITED" || invitation.acceptedAt !== null) {
      throw new ConflictError("That invitation is no longer pending.");
    }
    await this.requireProject(invitation.projectId);
    if (await this.members.findActiveByUserAndProject(invitation.projectId, actorId)) {
      throw new ConflictError("You are already an active member of this project.");
    }
    if (invitation.role === "WORKER") {
      const company = invitation.companyMemberId === null ? null : await this.members.findByProjectAndId(invitation.projectId, invitation.companyMemberId);
      if (!company || company.role !== "COMPANY" || company.status !== "ACTIVE") throw new ConflictError("The sponsoring company is no longer active in this project.");
    }

    const projectMembers = await this.members.findByProject(invitation.projectId);
    const owner = projectMembers.find((member) => member.role === "OWNER" && member.status === "ACTIVE");
    if (!owner) throw new ConflictError("The project has no active owner.");

    const member = await this.invitations.acceptWithMember(invitationId, {
      projectId: invitation.projectId,
      userId: actorId,
      role: invitation.role,
      status: "ACTIVE",
      companyMemberId: invitation.companyMemberId,
    });
    if (!member) throw new ConflictError("That invitation was changed by another request.");

    await this.bus.publish({
      type: "ProjectMemberAdded",
      projectId: invitation.projectId,
      ownerId: owner.userId,
      userId: actorId,
      role: invitation.role as InvitableRole,
    });
    return toProjectMember(member);
  }

  public async revokeInvitation(actorId: number, invitationId: number): Promise<void> {
    const invitation = await this.invitations.findById(invitationId);
    if (!invitation) throw new NotFoundError("The invitation does not exist.");
    const requester = await this.requireActiveMember(invitation.projectId, actorId);
    if (requester.role !== "OWNER" && !(requester.role === "COMPANY" && invitation.companyMemberId === requester.id)) throw new ForbiddenError();
    if (invitation.status !== "INVITED" || invitation.acceptedAt !== null) {
      throw new ConflictError("Only a pending invitation can be revoked.");
    }
    const changed = await this.invitations.updateStatus(invitationId, "INVITED", "REVOKED");
    if (!changed) throw new ConflictError("That invitation was changed by another request.");
  }

  public async removeMember(actorId: number, projectId: number, memberId: number): Promise<void> {
    await this.assertOwner(projectId, actorId);
    const member = await this.members.findByIdAndProject(memberId, projectId);
    if (!member) throw new NotFoundError("The project member does not exist.");
    if (member.role === "OWNER") throw new ConflictError("The project owner cannot be removed.");
    if (member.role === "COMPANY" && (await this.members.findByProject(projectId)).some((item) => item.role === "WORKER" && item.status === "ACTIVE" && item.companyMemberId === member.id)) {
      throw new ConflictError("Reassign this company's workers before removing it.");
    }
    if (member.status !== "ACTIVE") throw new ConflictError("Only an active member can be removed.");
    const changed = await this.members.updateStatus(memberId, "ACTIVE", "REMOVED");
    if (!changed) throw new ConflictError("That membership was changed by another request.");
    await this.bus.publish({ type: "ProjectMemberRemoved", projectId, memberId, userId: member.userId, role: member.role as Exclude<ProjectRole, "OWNER"> });
  }

  public async listMyProjects(userId: number): Promise<Project[]> {
    const projects = await this.projects.findByUser(userId);
    return projects.map(toProject);
  }

  public async listMyInvitations(userId: number): Promise<Invitation[]> {
    const invitations = await this.invitations.findByInvitee(userId);
    return invitations.map(toInvitation);
  }

  public async listProjectMembers(actorId: number, projectId: number): Promise<ProjectMember[]> {
    await this.requireProject(projectId);
    const requester = await this.members.findActiveByUserAndProject(projectId, actorId);
    if (!requester) throw new ForbiddenError();
    const members = await this.members.findByProject(projectId);
    const activeMembers = members.filter((member) => member.status === "ACTIVE");
    const scoped = requester.role === "COMPANY"
      ? activeMembers.filter((member) => member.id === requester.id || member.companyMemberId === requester.id)
      : requester.role === "WORKER"
        ? activeMembers.filter((member) => member.id === requester.id || member.id === requester.companyMemberId)
        : activeMembers;
    return scoped.map(toProjectMember);
  }

  public async assertProjectRole(
    projectId: number,
    userId: number,
    roles: readonly ProjectRole[],
  ): Promise<void> {
    await this.requireProject(projectId);
    if (!roles.length || roles.some((role) => !ALL_ROLES.includes(role))) {
      throw new ValidationError("At least one valid project role is required.");
    }
    const member = await this.members.findActiveByUserAndProject(projectId, userId);
    if (!member || !roles.includes(member.role as ProjectRole)) throw new ForbiddenError();
  }

  private async assertOwner(projectId: number, actorId: number): Promise<void> {
    await this.requireProject(projectId);
    const owner = await this.members.findActiveByUserAndProject(projectId, actorId);
    if (!owner || owner.role !== "OWNER") throw new ForbiddenError();
  }

  private async requireActiveMember(projectId: number, userId: number): Promise<ProjectMemberRecord> {
    await this.requireProject(projectId);
    const member = await this.members.findActiveByUserAndProject(projectId, userId);
    if (!member) throw new ForbiddenError();
    return member;
  }

  private async requireProject(projectId: number): Promise<ProjectRecord> {
    const project = await this.projects.findById(projectId);
    if (!project) throw new NotFoundError("The project does not exist.");
    return project;
  }
}

function isDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value)
    && !Number.isNaN(Date.parse(`${value}T00:00:00Z`))
    && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;
}

function toProject(record: ProjectRecord): Project {
  return {
    id: record.id,
    name: record.name,
    address: record.address,
    municipality: record.municipality,
    startDate: record.startDate,
    plannedEndDate: record.plannedEndDate,
  };
}

function toProjectMember(record: ProjectMemberRecord): ProjectMember {
  return {
    id: record.id,
    projectId: record.projectId,
    userId: record.userId,
    name: record.userName,
    role: record.role as ProjectRole,
    status: record.status as MembershipStatus,
    joinedAt: record.joinedAt,
    companyMemberId: record.companyMemberId,
  };
}

function toInvitation(record: InvitationRecord): Invitation {
  return {
    id: record.id,
    projectId: record.projectId,
    inviteeId: record.inviteeId,
    role: record.role as ProjectRole,
    companyMemberId: record.companyMemberId,
    status: record.status as Invitation["status"],
    createdAt: record.createdAt,
    acceptedAt: record.acceptedAt,
  };
}
