import { beforeEach, describe, expect, it } from "vitest";
import type { PhaseRecord } from "../../data/phases/PhaseRecord.js";
import type { PhaseRepository } from "../../data/phases/PhaseRepository.js";
import type { PhaseReviewRecord } from "../../data/phases/PhaseReviewRecord.js";
import type { PhaseReviewRepository } from "../../data/phases/PhaseReviewRepository.js";
import type { ProgressReportRecord } from "../../data/phases/ProgressReportRecord.js";
import type { ProgressReportRepository } from "../../data/phases/ProgressReportRepository.js";
import type { IBudgetFacade } from "../budget/IBudgetFacade.js";
import type { PhaseCostSummary } from "../budget/PhaseCostSummary.js";
import type { IProjectsFacade, ProjectRole } from "../projects/IProjectsFacade.js";
import { ConflictError } from "../shared/ConflictError.js";
import type { DomainEvent } from "../shared/DomainEvent.js";
import type { EventBus } from "../shared/EventBus.js";
import type { DocumentCategory, FileStorage } from "../shared/FileStorage.js";
import { ForbiddenError } from "../shared/ForbiddenError.js";
import { NotFoundError } from "../shared/NotFoundError.js";
import { ValidationError } from "../shared/ValidationError.js";
import type { ITasksFacade, PhaseTaskSummary } from "../tasks/ITasksFacade.js";
import { InvalidTransitionError } from "./InvalidTransitionError.js";
import { PhaseService } from "./PhaseService.js";
import { PhaseStatus } from "./PhaseStatus.js";

// In-memory stand-ins for the database and the other modules, so PhaseService is tested alone.

const PROJECT = 7;
const COMPANY = 1;
const OWNER = 2;
const ARCHITECT = 3;
const OUTSIDER = 9;

class FakePhases {
  public rows = new Map<number, PhaseRecord>();
  public decisions: PhaseReviewRecord[] = [];
  /** true = another request already changed the status, so the conditional update finds nothing. */
  public changedMeanwhile = false;

  public async insert(phase: Omit<PhaseRecord, "id">): Promise<PhaseRecord> {
    const record = { id: this.rows.size + 1, ...phase };
    this.rows.set(record.id, { ...record });
    return record;
  }
  public async findById(id: number): Promise<PhaseRecord | null> {
    const row = this.rows.get(id);
    return row ? { ...row } : null;
  }
  public async findByProject(projectId: number): Promise<PhaseRecord[]> {
    return [...this.rows.values()].filter((row) => row.projectId === projectId).sort((a, b) => a.order - b.order);
  }
  public async updateStatus(id: number, from: string, to: string): Promise<boolean> {
    const row = this.rows.get(id);
    if (!row || row.status !== from || this.changedMeanwhile) return false;
    row.status = to;
    return true;
  }
  public async saveDecision(
    id: number,
    from: string,
    to: string,
    review: Pick<PhaseReviewRecord, "decision" | "comment" | "decidedBy">,
  ): Promise<PhaseReviewRecord | null> {
    if (!(await this.updateStatus(id, from, to))) return null;
    const record = { id: this.decisions.length + 1, phaseId: id, ...review, decidedAt: "2026-12-15T10:00:00Z" };
    this.decisions.push(record);
    return record;
  }
}

class FakeReports {
  public rows: ProgressReportRecord[] = [];
  public async insert(report: Omit<ProgressReportRecord, "id" | "createdAt">): Promise<ProgressReportRecord> {
    const record = { id: this.rows.length + 1, ...report, createdAt: "2026-12-15T09:00:00Z" };
    this.rows.push(record);
    return record;
  }
  public async findByPhase(phaseId: number): Promise<ProgressReportRecord[]> {
    return this.rows.filter((row) => row.phaseId === phaseId).reverse();
  }
}

class FakeReviews {
  public constructor(private readonly phases: FakePhases) {}
  public async findByPhase(phaseId: number): Promise<PhaseReviewRecord[]> {
    return this.phases.decisions.filter((row) => row.phaseId === phaseId).reverse();
  }
}

/** Like D's real check: async, and throws ForbiddenError when the user lacks the role. */
class FakeProjects {
  public roles = new Map<number, ProjectRole>([
    [COMPANY, "COMPANY"],
    [OWNER, "OWNER"],
    [ARCHITECT, "ARCHITECT"],
  ]);
  public failWith: Error | null = null;
  public async assertProjectRole(projectId: number, userId: number, roles: readonly ProjectRole[]): Promise<void> {
    if (this.failWith) throw this.failWith;
    const role = projectId === PROJECT ? this.roles.get(userId) : undefined;
    if (!role || !roles.includes(role)) throw new ForbiddenError();
  }
}

class FakeTasks {
  public summary: PhaseTaskSummary = { total: 3, done: 3, open: 0, overdue: 0 };
  public async getPhaseTaskSummary(): Promise<PhaseTaskSummary> {
    return this.summary;
  }
}

const COSTS: PhaseCostSummary = { planned: 500000, spent: 120000, remaining: 380000, status: "WITHIN_BUDGET" };

/** Like B's LocalFileStorage: throws NotFoundError when the document is not a photo of this project. */
class FakeFiles {
  public photosOfProject = new Set([1, 4, 5]);
  public async assertBelongsToProject(documentId: number, projectId: number, category?: DocumentCategory): Promise<void> {
    if (projectId !== PROJECT || category !== "PHOTO" || !this.photosOfProject.has(documentId)) {
      throw new NotFoundError("The uploaded document does not belong to this project.");
    }
  }
}

class FakeBus {
  public events: DomainEvent[] = [];
  public async publish(event: DomainEvent): Promise<void> {
    this.events.push(event);
  }
}

let phases: FakePhases;
let reports: FakeReports;
let projects: FakeProjects;
let tasks: FakeTasks;
let bus: FakeBus;
let service: PhaseService;

beforeEach(() => {
  phases = new FakePhases();
  reports = new FakeReports();
  projects = new FakeProjects();
  tasks = new FakeTasks();
  bus = new FakeBus();
  service = new PhaseService(
    phases as unknown as PhaseRepository,
    reports as unknown as ProgressReportRepository,
    new FakeReviews(phases) as unknown as PhaseReviewRepository,
    projects as unknown as IProjectsFacade,
    tasks as unknown as ITasksFacade,
    { getPhaseCostSummary: async () => COSTS } as unknown as IBudgetFacade,
    new FakeFiles() as unknown as FileStorage,
    bus as unknown as EventBus,
  );
});

/** Puts a phase of the test project in the fake database, in the given status. */
async function seed(status: PhaseStatus, order = 1): Promise<number> {
  const record = await phases.insert({
    projectId: PROJECT,
    name: `Faza ${order}`,
    order,
    status,
    plannedStart: "2026-12-01",
    plannedEnd: "2026-12-20",
  });
  return record.id;
}

const statusOf = (id: number) => phases.rows.get(id)?.status;

describe("createPhase", () => {
  it("lets the company create a phase that has not started", async () => {
    const phase = await service.createPhase(COMPANY, PROJECT, "  Themelet ", 1, "2026-12-01", "2026-12-20");
    expect(phase.getStatus()).toBe(PhaseStatus.NOT_STARTED);
    expect(phase.name).toBe("Themelet");
    expect(phases.rows.size).toBe(1);
  });

  it("checks the role before the data", async () => {
    await expect(service.createPhase(OWNER, PROJECT, "", 1, "2026-12-01", "2026-12-20")).rejects.toThrow(ForbiddenError);
  });

  it("refuses an empty name, a bad order and a start after the end", async () => {
    await expect(service.createPhase(COMPANY, PROJECT, "  ", 1, "2026-12-01", "2026-12-20")).rejects.toThrow(ValidationError);
    await expect(service.createPhase(COMPANY, PROJECT, "Muret", 0, "2026-12-01", "2026-12-20")).rejects.toThrow(ValidationError);
    await expect(service.createPhase(COMPANY, PROJECT, "Muret", 1.5, "2026-12-01", "2026-12-20")).rejects.toThrow(ValidationError);
    await expect(service.createPhase(COMPANY, PROJECT, "Muret", 2, "2026-12-21", "2026-12-20")).rejects.toThrow(ValidationError);
    expect(phases.rows.size).toBe(0);
  });
});

describe("startPhase", () => {
  it("starts a phase for the company", async () => {
    const id = await seed(PhaseStatus.NOT_STARTED);
    const phase = await service.startPhase(COMPANY, id);
    expect(phase.getStatus()).toBe(PhaseStatus.IN_PROGRESS);
    expect(statusOf(id)).toBe(PhaseStatus.IN_PROGRESS);
  });

  it("answers in the op-spec order: missing, then role, then state", async () => {
    await expect(service.startPhase(COMPANY, 99)).rejects.toThrow(NotFoundError);
    const id = await seed(PhaseStatus.IN_PROGRESS);
    await expect(service.startPhase(OWNER, id)).rejects.toThrow(ForbiddenError);
    await expect(service.startPhase(COMPANY, id)).rejects.toThrow(InvalidTransitionError);
  });

  it("refuses when another request changed the phase first", async () => {
    const id = await seed(PhaseStatus.NOT_STARTED);
    phases.changedMeanwhile = true;
    await expect(service.startPhase(COMPANY, id)).rejects.toThrow("changed by another request");
  });
});

describe("addProgressReport", () => {
  it("saves the report with the company as the author", async () => {
    const id = await seed(PhaseStatus.IN_PROGRESS);
    const report = await service.addProgressReport(COMPANY, id, " Gërmimi përfundoi ", [4, 5]);
    expect(report).toMatchObject({ phaseId: id, authorId: COMPANY, description: "Gërmimi përfundoi", photoIds: [4, 5] });
    expect(statusOf(id)).toBe(PhaseStatus.IN_PROGRESS);
  });

  it("refuses a report outside the work states, or without text", async () => {
    const waiting = await seed(PhaseStatus.AWAITING_APPROVAL);
    await expect(service.addProgressReport(COMPANY, waiting, "Teksti", [])).rejects.toThrow(InvalidTransitionError);
    const working = await seed(PhaseStatus.CORRECTION_REQUESTED, 2);
    await expect(service.addProgressReport(COMPANY, working, " ", [])).rejects.toThrow(ValidationError);
    expect(reports.rows).toHaveLength(0);
  });

  it("refuses a photo that was not uploaded to this project, and saves nothing", async () => {
    const id = await seed(PhaseStatus.IN_PROGRESS);
    await expect(service.addProgressReport(COMPANY, id, "Muret", [4, 99])).rejects.toThrow(ValidationError);
    expect(reports.rows).toHaveLength(0);
  });
});

describe("submitForApproval", () => {
  it("submits the phase and then publishes PhaseSubmitted", async () => {
    const id = await seed(PhaseStatus.IN_PROGRESS);
    const phase = await service.submitForApproval(COMPANY, id);
    expect(phase.getStatus()).toBe(PhaseStatus.AWAITING_APPROVAL);
    expect(bus.events).toEqual([{ type: "PhaseSubmitted", phaseId: id, projectId: PROJECT }]);
  });

  it("refuses while tasks are open, and saves and publishes nothing", async () => {
    const id = await seed(PhaseStatus.IN_PROGRESS);
    tasks.summary = { total: 3, done: 1, open: 2, overdue: 0 };
    await expect(service.submitForApproval(COMPANY, id)).rejects.toThrow(ConflictError);
    expect(statusOf(id)).toBe(PhaseStatus.IN_PROGRESS);
    expect(bus.events).toEqual([]);
  });

  it("publishes nothing when the save loses to another request", async () => {
    const id = await seed(PhaseStatus.CORRECTION_REQUESTED);
    phases.changedMeanwhile = true;
    await expect(service.submitForApproval(COMPANY, id)).rejects.toThrow(ConflictError);
    expect(bus.events).toEqual([]);
  });
});

describe("approvePhase", () => {
  it("saves the decision with the status and publishes PhaseApproved", async () => {
    const id = await seed(PhaseStatus.AWAITING_APPROVAL);
    const review = await service.approvePhase(OWNER, id);
    expect(review).toMatchObject({ phaseId: id, decision: "APPROVED", comment: "", decidedBy: OWNER });
    expect(statusOf(id)).toBe(PhaseStatus.APPROVED);
    expect(bus.events).toEqual([{ type: "PhaseApproved", phaseId: id, projectId: PROJECT, ownerId: OWNER }]);
  });

  it("is only for the owner", async () => {
    const id = await seed(PhaseStatus.AWAITING_APPROVAL);
    await expect(service.approvePhase(COMPANY, id)).rejects.toThrow(ForbiddenError);
  });

  it("saves and publishes nothing when the owner clicks twice", async () => {
    const id = await seed(PhaseStatus.AWAITING_APPROVAL);
    phases.changedMeanwhile = true;
    await expect(service.approvePhase(OWNER, id, "Mirë")).rejects.toThrow(ConflictError);
    expect(phases.decisions).toEqual([]);
    expect(bus.events).toEqual([]);
  });
});

describe("requestCorrection", () => {
  it("saves the decision and publishes CorrectionRequested with the comment", async () => {
    const id = await seed(PhaseStatus.AWAITING_APPROVAL);
    const review = await service.requestCorrection(OWNER, id, " Mungon armatura ");
    expect(review.decision).toBe("CORRECTION_REQUESTED");
    expect(statusOf(id)).toBe(PhaseStatus.CORRECTION_REQUESTED);
    expect(bus.events).toEqual([{ type: "CorrectionRequested", phaseId: id, projectId: PROJECT, comment: "Mungon armatura" }]);
  });

  it("checks role, then comment, then state", async () => {
    const id = await seed(PhaseStatus.IN_PROGRESS);
    await expect(service.requestCorrection(COMPANY, id, "")).rejects.toThrow(ForbiddenError);
    await expect(service.requestCorrection(OWNER, id, "  ")).rejects.toThrow(ValidationError);
    await expect(service.requestCorrection(OWNER, id, "Rregullo murin")).rejects.toThrow(InvalidTransitionError);
  });
});

describe("getPhaseDetail", () => {
  it("shows the costs to the owner but not to the architect", async () => {
    const id = await seed(PhaseStatus.IN_PROGRESS);
    await service.addProgressReport(COMPANY, id, "Raporti 1", [1]);
    const forOwner = await service.getPhaseDetail(OWNER, id);
    expect(forOwner.costs).toEqual(COSTS);
    expect(forOwner.tasks).toEqual(tasks.summary);
    expect(forOwner.reports.map((report) => report.description)).toEqual(["Raporti 1"]);
    expect((await service.getPhaseDetail(ARCHITECT, id)).costs).toBeNull();
  });

  it("is closed to people outside the project", async () => {
    const id = await seed(PhaseStatus.IN_PROGRESS);
    await expect(service.getPhaseDetail(OUTSIDER, id)).rejects.toThrow(ForbiddenError);
  });

  it("does not hide a real error behind costs = null", async () => {
    const id = await seed(PhaseStatus.IN_PROGRESS);
    projects.failWith = new Error("database down");
    await expect(service.getPhaseDetail(OWNER, id)).rejects.toThrow("database down");
  });
});

describe("getProjectOverview", () => {
  it("lists the phases in their order, with tasks and costs", async () => {
    await seed(PhaseStatus.NOT_STARTED, 2);
    await seed(PhaseStatus.APPROVED, 1);
    const overview = await service.getProjectOverview(OWNER, PROJECT);
    expect(overview.phases.map((item) => item.phase.order)).toEqual([1, 2]);
    expect(overview.phases[0].costs).toEqual(COSTS);
    const forArchitect = await service.getProjectOverview(ARCHITECT, PROJECT);
    expect(forArchitect.phases.every((item) => item.costs === null)).toBe(true);
  });

  it("is empty for a project without phases, and closed to outsiders", async () => {
    expect((await service.getProjectOverview(COMPANY, PROJECT)).phases).toEqual([]);
    await expect(service.getProjectOverview(OUTSIDER, PROJECT)).rejects.toThrow(ForbiddenError);
  });
});
