import { describe, expect, it, vi } from "vitest";
import { ForbiddenError } from "../shared/ForbiddenError.js";
import { TaskActorContext } from "./TaskActorContext.js";
import { TaskFactory } from "./TaskFactory.js";
import { TaskService } from "./TaskService.js";
import { CorrectionRequestedHandler } from "./CorrectionRequestedHandler.js";
import { PhaseApprovedHandler } from "./PhaseApprovedHandler.js";
import { ProjectMemberRemovedHandler } from "./ProjectMemberRemovedHandler.js";
import { ProjectWorkerCompanyChangedHandler } from "./ProjectWorkerCompanyChangedHandler.js";
import type { TaskRecord } from "../../data/tasks/TaskRecord.js";

function makeService() {
  const repository = {
    findPhase: vi.fn().mockResolvedValue({ projectId: 12, status: "IN_PROGRESS" }),
    findById: vi.fn(),
    findByAssignee: vi.fn().mockResolvedValue([]),
    findByPhase: vi.fn().mockResolvedValue([]),
    insert: vi.fn(async (record: Omit<TaskRecord, "id">) => ({ id: 41, ...record })),
    update: vi.fn(),
    markPhaseApproved: vi.fn(),
    unassignWorkerTasks: vi.fn().mockResolvedValue(undefined),
    unassignWorkerTasksOutsideCompany: vi.fn().mockResolvedValue(undefined),
    isPhaseApproved: vi.fn().mockResolvedValue(false),
  };
  const projects = {
    assertProjectRole: vi.fn().mockResolvedValue(undefined),
    listProjectMembers: vi.fn().mockResolvedValue([
      { id: 5, projectId: 12, userId: 7, name: "Company A", role: "COMPANY", status: "ACTIVE", joinedAt: "2026-12-19", companyMemberId: null },
    ]),
  };
  const bus = { publish: vi.fn().mockResolvedValue(undefined) };
  const photos = { photoProofRequired: false, assertPhotosBelongToProject: vi.fn().mockResolvedValue(undefined) };
  const service = new TaskService(
    repository as never,
    projects as never,
    new TaskFactory(),
    bus as never,
    photos,
  );
  return { service, repository, projects };
}

describe("TaskService", () => {
  it("rejects a task operation when the project role check is refused", async () => {
    const { service, projects, repository } = makeService();
    projects.assertProjectRole.mockRejectedValueOnce(new ForbiddenError());

    await expect(TaskActorContext.run(7, () => service.createTask(3, "Pour concrete", "", "2026-12-20")))
      .rejects.toBeInstanceOf(ForbiddenError);
    expect(repository.insert).not.toHaveBeenCalled();
  });

  it("creates a CORRECTION task for a CorrectionRequested event", async () => {
    const { service, repository } = makeService();

    const handler = new CorrectionRequestedHandler(service);
    await handler.handle({ type: "CorrectionRequested", phaseId: 3, projectId: 12, comment: "Repair the stair edge" });

    expect(repository.insert).toHaveBeenCalledWith(expect.objectContaining({
      phaseId: 3,
      type: "CORRECTION",
      correctionComment: "Repair the stair edge",
      status: "TODO",
    }));
  });

  it("marks the phase closed after PhaseApproved", async () => {
    const { service, repository } = makeService();

    const handler = new PhaseApprovedHandler(service);
    await handler.handle({ type: "PhaseApproved", phaseId: 3, projectId: 12, ownerId: 8 });

    expect(repository.markPhaseApproved).toHaveBeenCalledWith(3);
  });

  it("rejects assigning a worker who belongs to another company", async () => {
    const { service, projects, repository } = makeService();
    projects.listProjectMembers.mockResolvedValue([
      { id: 5, projectId: 12, userId: 7, name: "Company A", role: "COMPANY", status: "ACTIVE", joinedAt: "2026-12-19", companyMemberId: null },
      { id: 6, projectId: 12, userId: 9, name: "Worker B", role: "WORKER", status: "ACTIVE", joinedAt: "2026-12-19", companyMemberId: 99 },
    ]);

    await expect(TaskActorContext.run(7, () => service.createTask(3, "Work", "", "2026-12-20", 9)))
      .rejects.toBeInstanceOf(ForbiddenError);
    expect(repository.insert).not.toHaveBeenCalled();
  });

  it("keeps a removed worker's tasks with the company and releases the assignee", async () => {
    const { service, repository } = makeService();
    const handler = new ProjectMemberRemovedHandler(service);
    await handler.handle({ type: "ProjectMemberRemoved", projectId: 12, memberId: 6, userId: 9, role: "WORKER" });
    expect(repository.unassignWorkerTasks).toHaveBeenCalledWith(12, 9);
    await handler.handle({ type: "ProjectMemberRemoved", projectId: 12, memberId: 7, userId: 10, role: "ARCHITECT" });
    expect(repository.unassignWorkerTasks).toHaveBeenCalledTimes(1);
  });

  it("releases old-company tasks when an owner transfers a worker", async () => {
    const { service, repository } = makeService();
    const handler = new ProjectWorkerCompanyChangedHandler(service);
    await handler.handle({ type: "ProjectWorkerCompanyChanged", projectId: 12, workerId: 9, fromCompanyMemberId: 5, toCompanyMemberId: 8 });
    expect(repository.unassignWorkerTasksOutsideCompany).toHaveBeenCalledWith(12, 9, 8);
  });

  it("caps a long correction comment to the 255-character task title", async () => {
    const { service, repository } = makeService();
    const comment = "x".repeat(2000);

    await service.createCorrectionTask({ phaseId: 3, projectId: 12, comment });

    const inserted = repository.insert.mock.calls[0][0];
    expect(inserted.title).toHaveLength(255);
    expect(inserted.description).toBe(comment);
  });

  it("keeps the evidence photos when the company reopens a DONE task", async () => {
    const { service, projects, repository } = makeService();
    projects.listProjectMembers.mockResolvedValue([
      { id: 5, projectId: 12, userId: 7, name: "Company A", role: "COMPANY", status: "ACTIVE", joinedAt: "2026-12-19", companyMemberId: null },
      { id: 6, projectId: 12, userId: 9, name: "Worker A", role: "WORKER", status: "ACTIVE", joinedAt: "2026-12-19", companyMemberId: 5 },
    ]);
    repository.findById.mockResolvedValue({
      id: 41, phaseId: 3, title: "Dig", description: "", deadline: "2026-12-20", status: "DONE", type: "NORMAL",
      assigneeId: 9, companyMemberId: 5, correctionComment: null, photoIds: [7],
    });

    await TaskActorContext.run(7, () => service.updateStatus(41, "IN_PROGRESS"));

    expect(repository.update).toHaveBeenCalledWith(expect.objectContaining({ status: "IN_PROGRESS", photoIds: [7] }));
  });

  it("checks project membership for the task summary only when a user is signed in", async () => {
    const { service, projects } = makeService();

    await expect(service.getPhaseTaskSummary(3)).resolves.toEqual({ total: 0, done: 0, open: 0, overdue: 0 });
    expect(projects.assertProjectRole).not.toHaveBeenCalled();

    projects.assertProjectRole.mockRejectedValueOnce(new ForbiddenError());
    await expect(TaskActorContext.run(8, () => service.getPhaseTaskSummary(3))).rejects.toBeInstanceOf(ForbiddenError);
  });
});
