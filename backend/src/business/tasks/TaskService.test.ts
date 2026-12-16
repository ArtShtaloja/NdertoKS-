import { describe, expect, it, vi } from "vitest";
import { ForbiddenError } from "../shared/ForbiddenError.js";
import { TaskActorContext } from "./TaskActorContext.js";
import { TaskFactory } from "./TaskFactory.js";
import { TaskService } from "./TaskService.js";
import { CorrectionRequestedHandler } from "./CorrectionRequestedHandler.js";
import { PhaseApprovedHandler } from "./PhaseApprovedHandler.js";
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
    isPhaseApproved: vi.fn().mockResolvedValue(false),
  };
  const projects = { assertProjectRole: vi.fn().mockResolvedValue(undefined) };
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
});
