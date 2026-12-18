import type { TaskDashboardRepository } from "../../data/tasks/TaskDashboardRepository.js";
import { NotFoundError } from "../shared/NotFoundError.js";

export class DashboardService {
  public constructor(private readonly repository: TaskDashboardRepository) {}

  public async listProjects(userId: number) {
    const projects = await this.repository.listAccessibleProjects(userId);
    const savedSelection = await this.repository.findSelectedProject(userId);
    const hasStoredSelection = projects.some((project) => project.id === savedSelection);
    const selectedProjectId = hasStoredSelection
      ? savedSelection
      : projects[0]?.id ?? null;
    return { projects, selectedProjectId, hasStoredSelection };
  }

  public async openProject(userId: number, projectId: number) {
    const dashboard = await this.repository.getProject(userId, projectId);
    if (!dashboard) throw new NotFoundError("The project does not exist.");
    if (!(await this.repository.saveSelection(userId, projectId))) throw new NotFoundError("The project does not exist.");
    dashboard.project.lastOpenedAt = new Date().toISOString();
    const previousProgress = await this.repository.saveMonthlyProgress(projectId, dashboard.project.progress);
    dashboard.project.progressChange = previousProgress === null ? null : dashboard.project.progress - previousProgress;
    return dashboard;
  }
}
