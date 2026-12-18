import { describe, expect, it, vi } from "vitest";
import { DashboardService } from "./DashboardService.js";

const projects = [
  { id: 5, name: "Dardania", progress: 33 },
  { id: 3, name: "Shtëpia Demo", progress: 25 },
];

function makeService() {
  const repository = {
    listAccessibleProjects: vi.fn().mockResolvedValue(projects),
    findSelectedProject: vi.fn().mockResolvedValue(5),
    getProject: vi.fn(),
    saveSelection: vi.fn().mockResolvedValue(true),
    saveMonthlyProgress: vi.fn().mockResolvedValue(28),
  };
  return { service: new DashboardService(repository as never), repository };
}

describe("DashboardService", () => {
  it("uses a saved selection only while it remains accessible, then falls back to latest recent", async () => {
    const { service, repository } = makeService();
    await expect(service.listProjects(6)).resolves.toMatchObject({ selectedProjectId: 5, hasStoredSelection: true });
    repository.findSelectedProject.mockResolvedValueOnce(99);
    await expect(service.listProjects(6)).resolves.toMatchObject({ selectedProjectId: 5, hasStoredSelection: false });
  });

  it("persists the opened project and reports progress change against last month", async () => {
    const { service, repository } = makeService();
    const payload = { project: { id: 5, progress: 33, lastOpenedAt: null }, phases: [], tasks: [], members: [], budget: null, photos: [], activity: [] };
    repository.getProject.mockResolvedValueOnce(payload);
    const result = await service.openProject(6, 5);
    expect(repository.saveSelection).toHaveBeenCalledWith(6, 5);
    expect(repository.saveMonthlyProgress).toHaveBeenCalledWith(5, 33);
    expect(result.project.progressChange).toBe(5);
    expect(result.project.lastOpenedAt).toBeTruthy();
  });

  it("does not persist a selection when project access is refused", async () => {
    const { service, repository } = makeService();
    repository.getProject.mockResolvedValueOnce(null);
    await expect(service.openProject(6, 99)).rejects.toThrow("The project does not exist.");
    expect(repository.saveSelection).not.toHaveBeenCalled();
  });
});
