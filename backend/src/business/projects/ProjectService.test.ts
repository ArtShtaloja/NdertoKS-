import { beforeEach, describe, expect, it } from "vitest";
import type { DomainEvent } from "../shared/DomainEvent.js";
import { ConflictError } from "../shared/ConflictError.js";
import { ForbiddenError } from "../shared/ForbiddenError.js";
import { NotFoundError } from "../shared/NotFoundError.js";
import type { EventBus } from "../shared/EventBus.js";
import type { InvitationRecord } from "../../data/projects/InvitationRecord.js";
import type { InvitationRepository } from "../../data/projects/InvitationRepository.js";
import type { ProjectMemberRecord } from "../../data/projects/ProjectMemberRecord.js";
import type { ProjectMemberRepository } from "../../data/projects/ProjectMemberRepository.js";
import type { ProjectRecord } from "../../data/projects/ProjectRecord.js";
import type { ProjectRepository } from "../../data/projects/ProjectRepository.js";
import { ProjectService } from "./ProjectService.js";

class FakeProjects {
  public rows: ProjectRecord[] = [];

  public async insert(project: Omit<ProjectRecord, "id">): Promise<ProjectRecord> {
    const record = { id: this.rows.length + 1, ...project };
    this.rows.push(record);
    return record;
  }

  public async findById(projectId: number): Promise<ProjectRecord | null> {
    return this.rows.find((project) => project.id === projectId) ?? null;
  }

  public async findByUser(userId: number): Promise<ProjectRecord[]> {
    return this.rows.filter((project) => members.rows.some((member) =>
      member.projectId === project.id && member.userId === userId && member.status === "ACTIVE",
    ));
  }
}

class FakeMembers {
  public rows: ProjectMemberRecord[] = [];

  public async insert(member: Omit<ProjectMemberRecord, "id" | "joinedAt" | "userName">): Promise<ProjectMemberRecord> {
    const record: ProjectMemberRecord = {
      id: this.rows.length + 1,
      ...member,
      userName: member.userId === 1 ? "Arta Owner" : member.userId === 2 ? "Blerim Company" : "Drita Architect",
      joinedAt: "2026-12-16T10:00:00Z",
    };
    this.rows.push(record);
    return record;
  }

  public async findByProject(projectId: number): Promise<ProjectMemberRecord[]> {
    return this.rows.filter((member) => member.projectId === projectId);
  }

  public async findByUser(userId: number): Promise<ProjectMemberRecord[]> { return this.rows.filter((member) => member.userId === userId); }

  public async findByProjectAndId(projectId: number, memberId: number): Promise<ProjectMemberRecord | null> {
    return this.rows.find((member) => member.projectId === projectId && member.id === memberId) ?? null;
  }

  public async assignWorkerToCompany(workerMemberId: number, companyMemberId: number): Promise<boolean> {
    const index = this.rows.findIndex((member) => member.id === workerMemberId);
    if (index < 0) return false;
    this.rows[index] = { ...this.rows[index], companyMemberId };
    return true;
  }

  public async findActiveByUserAndProject(projectId: number, userId: number): Promise<ProjectMemberRecord | null> {
    return this.rows.find((member) =>
      member.projectId === projectId && member.userId === userId && member.status === "ACTIVE",
    ) ?? null;
  }

  public async findByIdAndProject(memberId: number, projectId: number): Promise<ProjectMemberRecord | null> {
    return this.rows.find((member) => member.id === memberId && member.projectId === projectId) ?? null;
  }

  public async updateStatus(memberId: number, from: string, to: string): Promise<boolean> {
    const member = this.rows.find((row) => row.id === memberId && row.status === from);
    if (!member) return false;
    this.rows = this.rows.map((row) => row.id === memberId ? { ...row, status: to } : row);
    return true;
  }
}

class FakeInvitations {
  public rows: InvitationRecord[] = [];
  public users = new Map<string, number>([["guest@example.com", 2], ["worker@example.com", 3]]);

  public async insert(invitation: Omit<InvitationRecord, "id" | "createdAt" | "acceptedAt">): Promise<InvitationRecord> {
    const record: InvitationRecord = {
      id: this.rows.length + 1,
      ...invitation,
      createdAt: "2026-12-16T10:00:00Z",
      acceptedAt: null,
    };
    this.rows.push(record);
    return record;
  }

  public async findById(invitationId: number): Promise<InvitationRecord | null> {
    return this.rows.find((invitation) => invitation.id === invitationId) ?? null;
  }

  public async findByInvitee(userId: number): Promise<InvitationRecord[]> {
    return this.rows.filter((invitation) =>
      invitation.inviteeId === userId && invitation.status === "INVITED" && invitation.acceptedAt === null,
    );
  }

  public async hasPendingForInvitee(userId: number): Promise<boolean> {
    return this.rows.some((invitation) => invitation.inviteeId === userId && invitation.status === "INVITED" && invitation.acceptedAt === null);
  }

  public async findInviteeIdByEmail(email: string): Promise<number | null> {
    return this.users.get(email.trim().toLowerCase()) ?? null;
  }

  public async updateStatus(invitationId: number, from: string, to: string): Promise<boolean> {
    const invitation = this.rows.find((row) => row.id === invitationId && row.status === from && row.acceptedAt === null);
    if (!invitation) return false;
    this.rows = this.rows.map((row) => row.id === invitationId ? { ...row, status: to } : row);
    return true;
  }

  public async acceptWithMember(
    invitationId: number,
    member: Omit<ProjectMemberRecord, "id" | "joinedAt" | "userName">,
  ): Promise<ProjectMemberRecord | null> {
    const invitation = this.rows.find((row) => row.id === invitationId && row.status === "INVITED" && row.acceptedAt === null);
    if (!invitation) return null;
    this.rows = this.rows.map((row) => row.id === invitationId ? { ...row, acceptedAt: "2026-12-16T10:01:00Z" } : row);
    return members.insert(member);
  }
}

class FakeBus {
  public events: DomainEvent[] = [];
  public async publish(event: DomainEvent): Promise<void> { this.events.push(event); }
}

let projects: FakeProjects;
let members: FakeMembers;
let invitations: FakeInvitations;
let bus: FakeBus;
let service: ProjectService;

beforeEach(() => {
  projects = new FakeProjects();
  members = new FakeMembers();
  invitations = new FakeInvitations();
  bus = new FakeBus();
  service = new ProjectService(
    projects as unknown as ProjectRepository,
    members as unknown as ProjectMemberRepository,
    invitations as unknown as InvitationRepository,
    bus as unknown as EventBus,
  );
});

async function createOwnedProject(): Promise<number> {
  return (await service.createProject(1, "House", "Main street", "Prishtina", "2027-12-20")).id;
}

describe("ProjectService", () => {
  it("creates the caller as the active project owner", async () => {
    const project = await service.createProject(1, "House", "Main street", "Prishtina", "2027-12-20");
    const today = new Date();
    const localDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    expect(project.startDate).toBe(localDate);
    expect(members.rows).toHaveLength(1);
    expect(members.rows[0]).toMatchObject({ projectId: project.id, userId: 1, role: "OWNER", status: "ACTIVE" });
  });

  it("allows only the active owner to invite an existing user and publishes the exact event", async () => {
    const projectId = await createOwnedProject();
    const invitation = await service.inviteMember(1, projectId, "guest@example.com", "COMPANY");
    expect(invitation).toMatchObject({ projectId, inviteeId: 2, role: "COMPANY", status: "INVITED" });
    expect(bus.events[0]).toEqual({
      type: "ProjectInvitationCreated",
      projectId,
      invitationId: invitation.id,
      inviteeId: 2,
      role: "COMPANY",
    });
    await expect(service.inviteMember(2, projectId, "guest@example.com", "WORKER")).rejects.toBeInstanceOf(ForbiddenError);
    await expect(service.inviteMember(1, projectId, "missing@example.com", "COMPANY")).rejects.toBeInstanceOf(NotFoundError);
  });

  it("accepts only the invitee, activates membership, and publishes ProjectMemberAdded", async () => {
    const projectId = await createOwnedProject();
    const invitation = await service.inviteMember(1, projectId, "guest@example.com", "ARCHITECT");
    await expect(service.acceptInvitation(1, invitation.id)).rejects.toBeInstanceOf(ForbiddenError);

    const member = await service.acceptInvitation(2, invitation.id);
    expect(member).toMatchObject({ projectId, userId: 2, role: "ARCHITECT", status: "ACTIVE" });
    expect(await service.listMyInvitations(2)).toEqual([]);
    expect(bus.events.at(-1)).toEqual({
      type: "ProjectMemberAdded",
      projectId,
      ownerId: 1,
      userId: 2,
      role: "ARCHITECT",
    });
    await expect(service.acceptInvitation(2, invitation.id)).rejects.toBeInstanceOf(ConflictError);
  });

  it("revokes a pending invitation and rejects later acceptance", async () => {
    const projectId = await createOwnedProject();
    const invitation = await service.inviteMember(1, projectId, "guest@example.com", "ARCHITECT");
    await service.revokeInvitation(1, invitation.id);
    await expect(service.acceptInvitation(2, invitation.id)).rejects.toBeInstanceOf(ConflictError);
    await expect(service.revokeInvitation(1, invitation.id)).rejects.toBeInstanceOf(ConflictError);
  });

  it("removes an active non-owner and rejects attempts to remove the owner", async () => {
    const projectId = await createOwnedProject();
    const companyInvitation = await service.inviteMember(1, projectId, "guest@example.com", "COMPANY");
    const company = await service.acceptInvitation(2, companyInvitation.id);
    const invitation = await service.inviteMember(1, projectId, "worker@example.com", "WORKER", company.id);
    const member = await service.acceptInvitation(3, invitation.id);
    await expect(service.removeMember(2, projectId, member.id)).rejects.toBeInstanceOf(ForbiddenError);
    await service.removeMember(1, projectId, member.id);
    await expect(service.assertProjectRole(projectId, 3, ["WORKER"])).rejects.toBeInstanceOf(ForbiddenError);
    await expect(service.removeMember(1, projectId, members.rows[0].id)).rejects.toBeInstanceOf(ConflictError);
  });

  it("checks roles only for active members and reports missing projects", async () => {
    const projectId = await createOwnedProject();
    await expect(service.assertProjectRole(projectId, 1, ["OWNER"])).resolves.toBeUndefined();
    await expect(service.assertProjectRole(projectId, 1, ["COMPANY"])).rejects.toBeInstanceOf(ForbiddenError);
    await expect(service.assertProjectRole(projectId, 88, ["OWNER"])).rejects.toBeInstanceOf(ForbiddenError);
    await expect(service.assertProjectRole(99, 1, ["OWNER"])).rejects.toBeInstanceOf(NotFoundError);
  });

  it("lists only active members for active project members", async () => {
    const projectId = await createOwnedProject();
    await members.insert({ projectId, userId: 3, role: "WORKER", status: "REMOVED", companyMemberId: null });
    expect(await service.listProjectMembers(1, projectId)).toHaveLength(1);
    await expect(service.listProjectMembers(3, projectId)).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("allows only project owners and uninvited new accounts to create projects", async () => {
    expect(await service.canCreateProject(88)).toBe(true);
    const projectId = await createOwnedProject();
    const invitation = await service.inviteMember(1, projectId, "guest@example.com", "COMPANY");
    expect(await service.canCreateProject(2)).toBe(false);
    await service.acceptInvitation(2, invitation.id);
    expect(await service.canCreateProject(2)).toBe(false);
    expect(await service.canCreateProject(1)).toBe(true);
    await expect(service.createProject(2, "Another", "Street", "City", "2027-12-20")).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("scopes worker invitations and membership views to their sponsoring company", async () => {
    const projectId = await createOwnedProject();
    const companyInvitation = await service.inviteMember(1, projectId, "guest@example.com", "COMPANY");
    const company = await service.acceptInvitation(2, companyInvitation.id);
    const workerInvitation = await service.inviteMember(2, projectId, "worker@example.com", "WORKER");
    const worker = await service.acceptInvitation(3, workerInvitation.id);
    expect(worker.companyMemberId).toBe(company.id);
    expect((await service.listProjectMembers(2, projectId)).map((member) => member.userId)).toEqual([2, 3]);
    await expect(service.inviteMember(2, projectId, "worker@example.com", "WORKER")).rejects.toBeInstanceOf(ConflictError);
  });
});
