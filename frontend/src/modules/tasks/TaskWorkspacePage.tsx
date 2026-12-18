import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router-dom";
import { apiClient } from "../../shared/ApiClient";
import type { PhaseDetail, PhaseOption, ProjectMember, ProjectOption, Task, TaskStatus } from "./types";
import "./tasks.css";

function isOverdue(task: Task): boolean {
  return task.status !== "DONE" && task.deadline < new Date().toISOString().slice(0, 10);
}

function formatDate(value: string): string {
  return new Date(`${value}T00:00:00`).toLocaleDateString();
}

function normalizeName(value: string): string {
  return value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase();
}

export function TaskWorkspacePage() {
  const { t } = useTranslation("tasks");
  const [searchParams, setSearchParams] = useSearchParams();
  const phaseId = Number(searchParams.get("phaseId"));
  const hasPhase = Number.isInteger(phaseId) && phaseId > 0;
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [projectId, setProjectId] = useState(() => searchParams.get("projectId") ?? "");
  const [phases, setPhases] = useState<PhaseOption[]>([]);
  const [phaseName, setPhaseName] = useState("");
  const [members, setMembers] = useState<ProjectMember[]>([]);
  const [myTasks, setMyTasks] = useState<Task[]>([]);
  const [boardTasks, setBoardTasks] = useState<Task[]>([]);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [workerSearch, setWorkerSearch] = useState("");
  const [reassignSearch, setReassignSearch] = useState("");

  const loadMyTasks = useCallback(async () => {
    setLoadError("");
    try {
      setMyTasks(await apiClient.get<Task[]>("/tasks/mine"));
    } catch {
      setLoadError(t("errors.load"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    apiClient.get<ProjectOption[]>("/projects").then(setProjects).catch(() => setLoadError(t("errors.projects")));
    if (!hasPhase) void loadMyTasks();
  }, [hasPhase, loadMyTasks, t]);

  useEffect(() => {
    if (!projectId) {
      setPhases([]);
      return;
    }
    apiClient.get<{ phases: Array<{ phase: PhaseOption }> }>(`/phases?projectId=${projectId}`)
      .then((overview) => setPhases(overview.phases.map((item) => item.phase)))
      .catch(() => setLoadError(t("errors.phases")));
  }, [projectId, t]);

  const loadBoard = useCallback(async () => {
    if (!hasPhase) return;
    setLoading(true);
    setLoadError("");
    try {
      const [tasks, detail] = await Promise.all([
        apiClient.get<Task[]>(`/tasks?phaseId=${phaseId}`),
        apiClient.get<PhaseDetail>(`/phases/${phaseId}`),
      ]);
      setBoardTasks(tasks);
      setPhaseName(detail.phase.name);
      setProjectId(String(detail.phase.projectId));
      const projectMembers = await apiClient.get<ProjectMember[]>(`/projects/${detail.phase.projectId}/members`);
      setMembers(projectMembers.filter((member) => member.status === "ACTIVE" && member.role === "WORKER"));
    } catch {
      setLoadError(t("errors.load"));
    } finally {
      setLoading(false);
    }
  }, [hasPhase, phaseId, t]);

  useEffect(() => {
    if (hasPhase) void loadBoard();
  }, [hasPhase, loadBoard]);

  const displayedTasks = useMemo(() => hasPhase ? boardTasks : myTasks, [boardTasks, hasPhase, myTasks]);
  const filteredWorkers = useMemo(() => {
    const query = normalizeName(workerSearch.trim());
    return members.filter((member) => !query || normalizeName(member.name).includes(query));
  }, [members, workerSearch]);
  const filteredReassignWorkers = useMemo(() => {
    const query = normalizeName(reassignSearch.trim());
    return members.filter((member) => !query || normalizeName(member.name).includes(query));
  }, [members, reassignSearch]);

  async function createTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setSaving(true);
    setActionError("");
    try {
      await apiClient.post<Task>("/tasks", {
        phaseId,
        title: String(data.get("title")),
        description: String(data.get("description")),
        deadline: String(data.get("deadline")),
        assigneeId: data.get("assigneeId") ? Number(data.get("assigneeId")) : undefined,
      });
      form.reset();
      await loadBoard();
    } catch {
      setActionError(t("errors.save"));
    } finally {
      setSaving(false);
    }
  }

  async function changeStatus(task: Task, status: TaskStatus) {
    setSaving(true);
    setActionError("");
    try {
      await apiClient.post<void>(`/tasks/${task.id}/status`, { status });
      if (hasPhase) await loadBoard();
      else await loadMyTasks();
      setSelectedTask((current) => current ? { ...current, status } : current);
    } catch {
      setActionError(t("errors.status"));
    } finally {
      setSaving(false);
    }
  }

  async function assign(task: Task, workerId: number) {
    setSaving(true);
    setActionError("");
    try {
      await apiClient.post<void>(`/tasks/${task.id}/assign`, { workerId });
      await loadBoard();
    } catch {
      setActionError(t("errors.assign"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="tasks-page">
      <header className="tasks-heading">
        <div>
          <div className="eyebrow">{t("eyebrow")}</div>
          <h1>{hasPhase ? phaseName || t("board.title") : t("myTasks.title")}</h1>
          <p>{hasPhase ? t("board.subtitle") : t("myTasks.subtitle")}</p>
        </div>
        {hasPhase && <Link className="button button-secondary" to="/tasks">{t("actions.myTasks")}</Link>}
      </header>

      {!hasPhase && (
        <div className="task-picker task-card">
          <label>
            <span>{t("picker.project")}</span>
            <select value={projectId} onChange={(event) => { const value = event.target.value; setProjectId(value); setSearchParams(value ? { projectId: value } : {}); }}>
              <option value="">{t("picker.chooseProject")}</option>
              {projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
            </select>
          </label>
          <label>
            <span>{t("picker.phase")}</span>
            <select
              value=""
              disabled={!phases.length}
              onChange={(event) => setSearchParams({ phaseId: event.target.value, ...(projectId ? { projectId } : {}) })}
            >
              <option value="">{t("picker.choosePhase")}</option>
              {phases.map((phase) => <option key={phase.id} value={phase.id}>{phase.name}</option>)}
            </select>
          </label>
        </div>
      )}

      {hasPhase && (
        <form className="task-create task-card" onSubmit={(event) => void createTask(event)}>
          <h2>{t("form.title")}</h2>
          <label><span>{t("fields.title")}</span><input name="title" required maxLength={255} /></label>
          <label><span>{t("fields.description")}</span><textarea name="description" rows={2} maxLength={10000} /></label>
          <div className="task-form-row">
            <label><span>{t("fields.deadline")}</span><input name="deadline" type="date" required /></label>
            <label><span>{t("fields.assignee")}</span>
              <input type="search" value={workerSearch} onChange={(event) => setWorkerSearch(event.target.value)} placeholder={t("fields.searchWorker")} aria-label={t("fields.searchWorker")} />
              <select name="assigneeId" defaultValue="">
                <option value="">{t("fields.unassigned")}</option>
                {filteredWorkers.map((member) => <option key={member.id} value={member.userId}>{member.name}</option>)}
                {filteredWorkers.length === 0 && <option value="" disabled>{t("states.noWorkersMatch")}</option>}
              </select>
            </label>
          </div>
          <button className="button button-primary" type="submit" disabled={saving}>{t("actions.create")}</button>
        </form>
      )}

      {actionError && <p className="task-error" role="alert">{actionError}</p>}
      {loadError && <p className="task-error" role="alert">{loadError}</p>}
      {loading ? <p className="task-empty">{t("states.loading")}</p> : displayedTasks.length === 0 ? (
        <p className="task-empty">{hasPhase ? t("states.emptyBoard") : t("states.emptyMine")}</p>
      ) : (
        <div className="task-layout">
          <div className="task-list">
            {displayedTasks.map((task) => {
              const overdue = task.overdue ?? isOverdue(task);
              return (
                <button
                  className={`task-card task-row${selectedTask?.id === task.id ? " selected" : ""}`}
                  key={task.id}
                  type="button"
                  onClick={() => setSelectedTask(task)}
                >
                  <span className={`task-status-dot task-status-${task.status.toLowerCase()}`} />
                  <span className="task-row-copy">
                    <strong>{task.title}</strong>
                    <small>{t("fields.deadlineValue", { date: formatDate(task.deadline) })}</small>
                  </span>
                  <span className="task-badges">
                    {task.type === "CORRECTION" && <span className="task-badge correction">{t("labels.correction")}</span>}
                    {overdue && <span className="task-badge overdue">{t("labels.overdue")}</span>}
                  </span>
                </button>
              );
            })}
          </div>
          {selectedTask && (
            <article className="task-card task-detail">
              <div className="task-detail-heading">
                <h2>{selectedTask.title}</h2>
                <button className="task-close" type="button" onClick={() => setSelectedTask(null)} aria-label={t("actions.close")}>×</button>
              </div>
              {selectedTask.type === "CORRECTION" && <span className="task-badge correction">{t("labels.correction")}</span>}
              <p>{selectedTask.description || t("detail.noDescription")}</p>
              <dl>
                <dt>{t("fields.status")}</dt><dd>{t(`status.${selectedTask.status}`)}</dd>
                <dt>{t("fields.deadline")}</dt><dd>{formatDate(selectedTask.deadline)}</dd>
                <dt>{t("fields.assignee")}</dt><dd>{members.find((member) => member.userId === selectedTask.assigneeId)?.name ?? (selectedTask.assigneeId === null ? t("fields.unassigned") : `#${selectedTask.assigneeId}`)}</dd>
              </dl>
              {actionError && <p className="task-error">{actionError}</p>}
              <div className="task-detail-actions">
                {selectedTask.status === "TODO" && <button className="button button-primary" disabled={saving} onClick={() => void changeStatus(selectedTask, "IN_PROGRESS")}>{t("actions.start")}</button>}
                {selectedTask.status === "IN_PROGRESS" && <button className="button button-primary" disabled={saving} onClick={() => void changeStatus(selectedTask, "DONE")}>{t("actions.complete")}</button>}
                {selectedTask.status === "DONE" && <button className="button button-secondary" disabled={saving} onClick={() => void changeStatus(selectedTask, "IN_PROGRESS")}>{t("actions.reopen")}</button>}
              </div>
              {hasPhase && members.length > 0 && (
                <label className="task-reassign"><span>{t("fields.reassign")}</span>
                  <input type="search" value={reassignSearch} onChange={(event) => setReassignSearch(event.target.value)} placeholder={t("fields.searchWorker")} aria-label={t("fields.searchWorker")} />
                  <select value="" onChange={(event) => { const workerId = Number(event.target.value); if (workerId) void assign(selectedTask, workerId); }}>
                    <option value="">{t("fields.chooseWorker")}</option>
                    {filteredReassignWorkers.map((member) => <option key={member.id} value={member.userId}>{member.name}</option>)}
                    {filteredReassignWorkers.length === 0 && <option value="" disabled>{t("states.noWorkersMatch")}</option>}
                  </select>
                </label>
              )}
            </article>
          )}
        </div>
      )}
    </section>
  );
}
