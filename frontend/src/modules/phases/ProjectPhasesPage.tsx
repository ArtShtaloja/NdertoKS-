import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router-dom";
import { apiClient } from "../../shared/ApiClient";
import { errorText, formatDate, formatMoney } from "./format";
import { PhaseStatusChip } from "./PhaseStatusChip";
import { ProjectPicker } from "./ProjectPicker";
import type { Phase, ProjectOverview } from "./types";
import "./phases.css";

/**
 * /phases?projectId=7: the project overview. All phases in their order, each with its status, tasks
 * and (for the owner and the company) costs. The company adds new phases here.
 */
export function ProjectPhasesPage() {
  const { t } = useTranslation("phases");
  const [searchParams, setSearchParams] = useSearchParams();
  const projectId = Number(searchParams.get("projectId"));
  const hasProject = Number.isInteger(projectId) && projectId > 0;

  const [overview, setOverview] = useState<ProjectOverview | null>(null);
  const [projectName, setProjectName] = useState("");
  const [currentProjectRole, setCurrentProjectRole] = useState<string | null>(null);
  const [loadError, setLoadError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoadError("");
    try {
      const [projectOverview, projects, members] = await Promise.all([
        apiClient.get<ProjectOverview>(`/phases?projectId=${projectId}`),
        apiClient.get<Array<{ id: number; name: string }>>("/projects"),
        apiClient.get<Array<{ userId: number; role: string; status: string }>>(`/projects/${projectId}/members`),
      ]);
      const currentUser = JSON.parse(localStorage.getItem("ndertoks_user") ?? "{}") as { id?: number };
      setOverview(projectOverview);
      setProjectName(projects.find((project) => project.id === projectId)?.name ?? "");
      setCurrentProjectRole(members.find((member) => member.userId === currentUser.id && member.status === "ACTIVE")?.role ?? null);
    } catch (error) {
      setLoadError(errorText(error, t));
    }
  }, [projectId, t]);

  // A new project starts empty, so the previous project's phases, name and role never show.
  useEffect(() => {
    setOverview(null);
    setProjectName("");
    setCurrentProjectRole(null);
  }, [projectId]);

  useEffect(() => {
    if (hasProject) void load();
  }, [hasProject, load]);

  async function createPhase(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setSaving(true);
    setFormError("");
    try {
      await apiClient.post<Phase>("/phases", {
        projectId,
        name: String(data.get("name")),
        order: Number(data.get("order")),
        plannedStart: String(data.get("plannedStart")),
        plannedEnd: String(data.get("plannedEnd")),
      });
      form.reset();
      setShowForm(false);
      await load();
    } catch (error) {
      setFormError(errorText(error, t));
    } finally {
      setSaving(false);
    }
  }

  if (!hasProject) return <ProjectPicker onPick={(id) => setSearchParams({ projectId: String(id) })} />;

  const phases = overview?.phases ?? [];
  const approved = phases.filter((item) => item.phase.status === "APPROVED").length;

  return (
    <section className="phases-page">
      <div className="phases-heading">
        <div>
          <div className="eyebrow">{t("eyebrow")}</div>
          <h1>{t("overview.title")}</h1>
          <p>{t("overview.subtitle", { projectName: projectName || t("overview.unknownProject"), approved, total: phases.length })}</p>
        </div>
        <div className="phases-heading-actions">
          <Link className="button button-secondary" to="/phases">{t("overview.otherProject")}</Link>
          {currentProjectRole === "COMPANY" && (
            <button className="button button-primary" type="button" onClick={() => setShowForm((open) => !open)}>
              {showForm ? t("actions.closeForm") : t("actions.newPhase")}
            </button>
          )}
        </div>
      </div>

      {showForm && currentProjectRole === "COMPANY" && (
        <form className="phase-card phase-form" onSubmit={createPhase}>
          <h2>{t("form.title")}</h2>
          <div className="phase-form-grid">
            <label className="phase-field full">
              <span>{t("form.name")}</span>
              <input name="name" required maxLength={120} placeholder={t("form.namePlaceholder")} />
            </label>
            <label className="phase-field">
              <span>{t("form.order")}</span>
              <input name="order" type="number" min={1} required defaultValue={phases.length + 1} />
            </label>
            <label className="phase-field">
              <span>{t("form.plannedStart")}</span>
              <input name="plannedStart" type="date" required />
            </label>
            <label className="phase-field">
              <span>{t("form.plannedEnd")}</span>
              <input name="plannedEnd" type="date" required />
            </label>
          </div>
          {formError && <p className="phase-feedback">{formError}</p>}
          <div className="phase-form-actions">
            <button className="button button-primary" type="submit" disabled={saving}>
              {saving ? t("actions.saving") : t("actions.create")}
            </button>
          </div>
        </form>
      )}

      {loadError && <div className="phase-empty error">{loadError}</div>}
      {!loadError && overview && phases.length === 0 && <div className="phase-empty">{t("overview.empty")}</div>}

      <div className="phase-list">
        {!loadError && phases.map(({ phase, tasks, costs }) => (
          <Link key={phase.id} className="phase-card phase-item" to={`/phases/${phase.id}`}>
            <span className="phase-order">{phase.order}</span>
            <div className="phase-item-main">
              <div className="phase-item-title">
                <strong>{phase.name}</strong>
                <PhaseStatusChip status={phase.status} />
              </div>
              <span className="phase-muted">{formatDate(phase.plannedStart)} – {formatDate(phase.plannedEnd)}</span>
            </div>
            <div className="phase-item-facts">
              <span>{t("tasks.short", { done: tasks.done, total: tasks.total })}</span>
              {tasks.overdue > 0 && <span className="phase-warning">{t("tasks.overdue", { count: tasks.overdue })}</span>}
              {costs && <span>{t("costs.short", { spent: formatMoney(costs.spent), planned: formatMoney(costs.planned) })}</span>}
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
