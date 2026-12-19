import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router-dom";
import { apiClient } from "../../shared/ApiClient";
import type { PhaseDetail, PhaseOption, ProjectMember, ProjectOption, Task, TaskStatus } from "./types";
import "./tasks.css";

type TaskDisplay = Task & { projectName?: string; phaseName?: string; phaseStatus?: string };

function isOverdue(task: Task): boolean {
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  return task.status !== "DONE" && task.deadline < today;
}

function formatDate(value: string): string {
  return new Date(`${value}T00:00:00`).toLocaleDateString();
}

function currentUserId(): number | null {
  try {
    const raw = localStorage.getItem("ndertoks_user");
    const id = raw ? (JSON.parse(raw) as { id?: unknown }).id : null;
    return typeof id === "number" ? id : null;
  } catch { return null; }
}

export function TaskWorkspacePage() {
  const { t } = useTranslation("tasks");
  const [searchParams, setSearchParams] = useSearchParams();
  const phaseId = Number(searchParams.get("phaseId"));
  const hasPhase = Number.isInteger(phaseId) && phaseId > 0;
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [projectId, setProjectId] = useState(() => searchParams.get("projectId") ?? "");
  const [phases, setPhases] = useState<PhaseOption[]>([]);
  const [projectNamesByPhaseId, setProjectNamesByPhaseId] = useState<Record<number, string>>({});
  const [phaseName, setPhaseName] = useState("");
  const [phaseStatus, setPhaseStatus] = useState("");
  const [members, setMembers] = useState<ProjectMember[]>([]);
  const [myTasks, setMyTasks] = useState<Task[]>([]);
  const [boardTasks, setBoardTasks] = useState<Task[]>([]);
  const [ownerProjectTasks, setOwnerProjectTasks] = useState<TaskDisplay[]>([]);
  const [selectedTask, setSelectedTask] = useState<TaskDisplay | null>(null);
  const [photoPreviews, setPhotoPreviews] = useState<Array<{ id: number; url: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [photoProjectId, setPhotoProjectId] = useState<number | null>(null);
  const [uploadedPhotoIds, setUploadedPhotoIds] = useState<number[]>([]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const loadMyTasks = useCallback(async () => {
    setLoadError("");
    try {
      const [tasks, accessibleProjects] = await Promise.all([
        apiClient.get<Task[]>("/tasks/mine"),
        apiClient.get<ProjectOption[]>("/projects"),
      ]);
      setMyTasks(tasks);
      setProjects(accessibleProjects);
      const phaseLists = await Promise.all(accessibleProjects.map(async (project) => {
        try {
          const overview = await apiClient.get<{ phases: Array<{ phase: PhaseOption }> }>(`/phases?projectId=${project.id}`);
          return { project, phases: overview.phases.map((item) => item.phase) };
        } catch {
          return { project, phases: [] as PhaseOption[] };
        }
      }));
      const namesByPhaseId: Record<number, string> = {};
      for (const item of phaseLists) {
        for (const phase of item.phases) namesByPhaseId[phase.id] = item.project.name;
      }
      setProjectNamesByPhaseId(namesByPhaseId);
    } catch {
      setLoadError(t("errors.load"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  const loadOwnerProjectTasks = useCallback(async (projectPhases: PhaseOption[], projectName: string) => {
    if (projectPhases.length === 0) {
      setOwnerProjectTasks([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError("");
    try {
      const groupedTasks = await Promise.all(projectPhases.map(async (phase) => {
        const tasks = await apiClient.get<Task[]>(`/tasks?phaseId=${phase.id}`);
        return tasks.map((task): TaskDisplay => ({
          ...task,
          projectName,
          phaseName: phase.name,
          phaseStatus: phase.status,
        }));
      }));
      setOwnerProjectTasks(groupedTasks.flat());
    } catch {
      setLoadError(t("errors.load"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    if (!hasPhase) void loadMyTasks();
    else apiClient.get<ProjectOption[]>("/projects").then(setProjects).catch(() => setLoadError(t("errors.projects")));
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

  useEffect(() => {
    if (hasPhase || !projectId) return;
    setMembers([]);
    apiClient.get<ProjectMember[]>(`/projects/${projectId}/members`)
      .then((projectMembers) => setMembers(projectMembers.filter((member) => member.status === "ACTIVE")))
      .catch(() => setLoadError(t("errors.load")));
  }, [hasPhase, projectId, t]);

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
      setPhaseStatus(detail.phase.status);
      setProjectId(String(detail.phase.projectId));
      const projectMembers = await apiClient.get<ProjectMember[]>(`/projects/${detail.phase.projectId}/members`);
      setMembers(projectMembers.filter((member) => member.status === "ACTIVE"));
      const actor = projectMembers.find((member) => member.userId === currentUserId());
      if (actor?.role === "OWNER") {
        const overview = await apiClient.get<{ phases: Array<{ phase: PhaseOption }> }>(`/phases?projectId=${detail.phase.projectId}`);
        const phaseOptions = overview.phases.map((item) => item.phase);
        let projectName = projects.find((item) => item.id === detail.phase.projectId)?.name;
        if (!projectName) {
          const accessibleProjects = await apiClient.get<ProjectOption[]>("/projects");
          setProjects(accessibleProjects);
          projectName = accessibleProjects.find((item) => item.id === detail.phase.projectId)?.name;
        }
        await loadOwnerProjectTasks(phaseOptions, projectName ?? t("states.projectUnknown"));
      } else {
        setOwnerProjectTasks([]);
      }
    } catch {
      setLoadError(t("errors.load"));
    } finally {
      setLoading(false);
    }
  }, [hasPhase, loadOwnerProjectTasks, phaseId, projects, t]);

  useEffect(() => {
    if (hasPhase) void loadBoard();
  }, [hasPhase, loadBoard]);

  useEffect(() => {
    setSelectedTask(null);
  }, [phaseId]);

  const currentMember = useMemo(() => members.find((member) => member.userId === currentUserId()), [members]);
  const displayedTasks = useMemo<TaskDisplay[]>(() => {
    if (currentMember?.role === "OWNER") return hasPhase ? boardTasks : ownerProjectTasks;
    if (hasPhase) return boardTasks;
    return myTasks.map((task) => ({ ...task, projectName: projectNamesByPhaseId[task.phaseId] }));
  }, [boardTasks, currentMember?.role, hasPhase, myTasks, ownerProjectTasks, projectNamesByPhaseId]);
  const workers = useMemo(() => members.filter((member) => member.status === "ACTIVE" && member.role === "WORKER"), [members]);

  const photoIdsKey = [...new Set([...(selectedTask?.photoIds ?? []), ...(selectedTask?.status === "IN_PROGRESS" ? uploadedPhotoIds : [])])].join(",");
  useEffect(() => {
    let cancelled = false;
    let objectUrls: string[] = [];
    const photoIds = photoIdsKey ? photoIdsKey.split(",").map(Number) : [];
    if (!photoIds.length) {
      setPhotoPreviews([]);
      return;
    }
    void Promise.all(photoIds.map(async (id) => {
      try {
        const blob = await apiClient.getBlob(`/budget/documents/${id}/content`);
        return { id, url: URL.createObjectURL(blob) };
      } catch {
        return null;
      }
    })).then((results) => {
      const available = results.filter((item): item is { id: number; url: string } => item !== null);
      if (cancelled) {
        available.forEach((item) => URL.revokeObjectURL(item.url));
        return;
      }
      objectUrls = available.map((item) => item.url);
      setPhotoPreviews(available);
    });
    return () => {
      cancelled = true;
      objectUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [photoIdsKey]);

  useEffect(() => {
    if (hasPhase || currentMember?.role !== "OWNER" || !projectId || phases.length === 0) return;
    const projectName = projects.find((project) => project.id === Number(projectId))?.name ?? t("states.projectUnknown");
    void loadOwnerProjectTasks(phases, projectName);
  }, [currentMember?.role, hasPhase, loadOwnerProjectTasks, phases, projectId, projects, t]);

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
      await apiClient.post<void>(`/tasks/${task.id}/status`, { status, photoIds: status === "DONE" ? uploadedPhotoIds : undefined });
      if (hasPhase) await loadBoard();
      else await loadMyTasks();
      setSelectedTask((current) => current ? { ...current, status, photoIds: status === "DONE" ? uploadedPhotoIds : current.photoIds } : current);
      if (status === "DONE") setUploadedPhotoIds([]);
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
      setSelectedTask((current) => current && current.id === task.id ? { ...current, assigneeId: workerId } : current);
    } catch {
      setActionError(t("errors.assign"));
    } finally {
      setSaving(false);
    }
  }

  async function selectTask(task: TaskDisplay) {
    setSelectedTask(task);
    setUploadedPhotoIds(task.photoIds ?? []);
    try {
      const detail = await apiClient.get<PhaseDetail>(`/phases/${task.phaseId}`);
      setPhotoProjectId(detail.phase.projectId);
      const projectMembers = await apiClient.get<ProjectMember[]>(`/projects/${detail.phase.projectId}/members`);
      setMembers(projectMembers.filter((member) => member.status === "ACTIVE"));
    } catch { setActionError(t("errors.load")); }
  }

  async function uploadPhoto(file: File) {
    if (!photoProjectId) return;
    setUploadingPhoto(true);
    setActionError("");
    try {
      const data = new FormData();
      data.set("projectId", String(photoProjectId));
      data.set("category", "PHOTO");
      data.set("file", file);
      const uploaded = await apiClient.post<{ id: number }>("/budget/documents", data);
      setUploadedPhotoIds((current) => [...new Set([...current, uploaded.id])]);
    } catch { setActionError(t("errors.photo")); }
    finally { setUploadingPhoto(false); }
  }

  return (
    <section className="tasks-page">
      <header className="tasks-heading">
        <div>
          <div className="eyebrow">{t("eyebrow")}</div>
          <h1>{hasPhase ? phaseName || t("board.title") : currentMember?.role === "OWNER" && projectId ? t("owner.title") : t("myTasks.title")}</h1>
          <p>{currentMember?.role === "OWNER" ? t("owner.subtitle") : hasPhase ? t("board.subtitle") : t("myTasks.subtitle")}</p>
          {hasPhase && currentMember?.role === "OWNER" && phaseStatus && (
            <span className={`task-phase-status task-phase-status-${phaseStatus.toLowerCase()}`}>{t(`phaseStatus.${phaseStatus}`)}</span>
          )}
        </div>
        {hasPhase && <Link className="button button-secondary" to={currentMember?.role === "OWNER" && projectId ? `/tasks?projectId=${projectId}` : "/tasks"}>{currentMember?.role === "OWNER" ? t("owner.projectTasks") : t("actions.myTasks")}</Link>}
      </header>

      {!hasPhase && (
        <div className="task-picker task-card">
          <label>
            <span>{t("picker.project")}</span>
            <select value={projectId} onChange={(event) => { const value = event.target.value; setProjectId(value); setPhases([]); if (currentMember?.role === "OWNER") { setMembers([]); setOwnerProjectTasks([]); } setSearchParams(value ? { projectId: value } : {}); }}>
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

      {hasPhase && currentMember?.role === "COMPANY" && phaseStatus === "APPROVED" && (
        <p className="task-phase-closed" role="status">{t("states.phaseClosed")}</p>
      )}

      {hasPhase && currentMember?.role === "COMPANY" && phaseStatus !== "APPROVED" && (
        <form className="task-create task-card" onSubmit={(event) => void createTask(event)}>
          <h2>{t("form.title")}</h2>
          <label><span>{t("fields.title")}</span><input name="title" required maxLength={255} /></label>
          <label><span>{t("fields.description")}</span><textarea name="description" rows={2} maxLength={10000} /></label>
          <div className="task-form-row">
            <label><span>{t("fields.deadline")}</span><input name="deadline" type="date" required /></label>
            <label><span>{t("fields.assignee")}</span>
              <select name="assigneeId" defaultValue="">
                <option value="">{t("fields.unassigned")}</option>
                {workers.map((member) => <option key={member.id} value={member.userId}>{member.name}</option>)}
              </select>
            </label>
          </div>
          <button className="button button-primary" type="submit" disabled={saving}>{t("actions.create")}</button>
        </form>
      )}

      {actionError && <p className="task-error" role="alert">{actionError}</p>}
      {loadError && <p className="task-error" role="alert">{loadError}</p>}
      {loading ? <p className="task-empty">{t("states.loading")}</p> : displayedTasks.length === 0 ? (
        <p className="task-empty">{currentMember?.role === "OWNER" ? t("owner.empty") : hasPhase ? t("states.emptyBoard") : t("states.emptyMine")}</p>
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
                  onClick={() => void selectTask(task)}
                >
                  <span className={`task-status-dot task-status-${task.status.toLowerCase()}`} />
                  <span className="task-row-copy">
                    <strong>{task.title}</strong>
                    <small>{t("fields.projectValue", { project: task.projectName ?? projectNamesByPhaseId[task.phaseId] ?? (hasPhase ? projects.find((project) => project.id === Number(projectId))?.name : undefined) ?? t("states.projectUnknown") })}</small>
                    {task.phaseName && <small>{t("fields.phaseValue", { phase: task.phaseName })}</small>}
                    <small>{t("fields.deadlineValue", { date: formatDate(task.deadline) })}</small>
                  </span>
                  <span className="task-badges">
                    {currentMember?.role === "OWNER" && <span className={`task-badge task-status-badge task-status-badge-${task.status.toLowerCase()}`}>{t(`status.${task.status}`)}</span>}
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
                {selectedTask.projectName && <><dt>{t("picker.project")}</dt><dd>{selectedTask.projectName}</dd></>}
                {selectedTask.phaseName && <><dt>{t("picker.phase")}</dt><dd>{selectedTask.phaseName}</dd></>}
                <dt>{t("fields.status")}</dt><dd>{t(`status.${selectedTask.status}`)}</dd>
                <dt>{t("fields.deadline")}</dt><dd>{formatDate(selectedTask.deadline)}</dd>
                <dt>{t("fields.assignee")}</dt><dd>{members.find((member) => member.userId === selectedTask.assigneeId)?.name ?? (selectedTask.assigneeId === null ? t("fields.unassigned") : `#${selectedTask.assigneeId}`)}</dd>
              </dl>
              <section className="task-evidence">
                <h3>{t("detail.evidencePhotos")}</h3>
                {photoPreviews.length > 0 ? (
                  <div className="task-photo-grid">
                    {photoPreviews.map((photo, index) => (
                      <a key={photo.id} href={photo.url} target="_blank" rel="noreferrer">
                        <img src={photo.url} alt={t("detail.photoAlt", { index: index + 1 })} />
                      </a>
                    ))}
                  </div>
                ) : <p>{t("detail.noEvidence")}</p>}
              </section>
              {selectedTask.status === "IN_PROGRESS" && ((currentMember?.role === "WORKER" && selectedTask.assigneeId === currentMember.userId) || currentMember?.role === "COMPANY") && <label className="task-photo-upload"><span>{t("fields.evidence")}</span><input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploadingPhoto} onChange={(event) => { const file = event.currentTarget.files?.[0]; if (file) void uploadPhoto(file); event.currentTarget.value = ""; }} />{uploadingPhoto && <small>{t("states.uploadingPhoto")}</small>}{uploadedPhotoIds.length > 0 && <small>{t("detail.photoCount", { count: uploadedPhotoIds.length })}</small>}</label>}
              {actionError && <p className="task-error">{actionError}</p>}
              <div className="task-detail-actions">
                {selectedTask.status === "TODO" && currentMember?.role === "WORKER" && selectedTask.assigneeId === currentMember.userId && <button className="button button-primary" disabled={saving} onClick={() => void changeStatus(selectedTask, "IN_PROGRESS")}>{t("actions.start")}</button>}
                {selectedTask.status === "IN_PROGRESS" && ((currentMember?.role === "WORKER" && selectedTask.assigneeId === currentMember.userId) || currentMember?.role === "COMPANY") && <button className="button button-primary" disabled={saving || uploadedPhotoIds.length === 0} onClick={() => void changeStatus(selectedTask, "DONE")}>{t("actions.complete")}</button>}
                {selectedTask.status === "DONE" && currentMember?.role === "COMPANY" && <button className="button button-secondary" disabled={saving} onClick={() => void changeStatus(selectedTask, "IN_PROGRESS")}>{t("actions.reopen")}</button>}
              </div>
              {hasPhase && currentMember?.role === "COMPANY" && phaseStatus !== "APPROVED" && workers.length > 0 && (
                <label className="task-reassign"><span>{t("fields.reassign")}</span>
                  <select value="" onChange={(event) => { const workerId = Number(event.target.value); if (workerId) void assign(selectedTask, workerId); }}>
                    <option value="">{t("fields.chooseWorker")}</option>
                    {workers.map((member) => <option key={member.id} value={member.userId}>{member.name}</option>)}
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
