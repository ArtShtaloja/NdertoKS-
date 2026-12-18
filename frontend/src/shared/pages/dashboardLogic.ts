export interface SelectableProject {
  id: number;
  updatedAt?: string;
  lastOpenedAt?: string | null;
}

export interface PhaseProgressValue {
  progress: number;
}

export function selectDashboardProject<T extends SelectableProject>(
  projects: readonly T[],
  persistedProjectId: number | undefined,
  urlProjectId: number | undefined,
  localLastOpened: ReadonlyMap<number, string>,
): T | null {
  if (projects.length === 0) return null;
  const persisted = projects.find((project) => project.id === persistedProjectId);
  if (persisted) return persisted;
  const sharedLink = projects.find((project) => project.id === urlProjectId);
  if (sharedLink) return sharedLink;
  return [...projects].sort((left, right) => {
    const leftOpened = Date.parse(left.lastOpenedAt ?? localLastOpened.get(left.id) ?? "") || 0;
    const rightOpened = Date.parse(right.lastOpenedAt ?? localLastOpened.get(right.id) ?? "") || 0;
    if (leftOpened !== rightOpened) return rightOpened - leftOpened;
    const leftUpdated = Date.parse(left.updatedAt ?? "") || 0;
    const rightUpdated = Date.parse(right.updatedAt ?? "") || 0;
    return rightUpdated - leftUpdated;
  })[0] ?? projects[0];
}

export function calculateOverallProgress(phases: readonly PhaseProgressValue[]): number {
  if (phases.length === 0) return 0;
  return Math.round(phases.reduce((sum, phase) => sum + Math.min(100, Math.max(0, phase.progress)), 0) / phases.length);
}

export function calculateBudgetPercent(spent: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round(spent / total * 100)));
}
