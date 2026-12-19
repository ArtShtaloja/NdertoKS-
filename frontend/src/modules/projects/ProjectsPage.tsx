import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { apiClient } from "../../shared/ApiClient";
import type { Invitation, Project } from "./types";
import "./projects.css";

export function ProjectsPage() {
  const { t } = useTranslation("projects");
  const [projects, setProjects] = useState<Project[]>([]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [activeTab, setActiveTab] = useState<"projects" | "invitations">("projects");
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [formError, setFormError] = useState(false);
  const [acceptError, setAcceptError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [canCreateProject, setCanCreateProject] = useState(false);

  async function loadData() {
    setLoading(true);
    setLoadError(false);
    try {
      const [projectRows, invitationRows, capabilities] = await Promise.all([
        apiClient.get<Project[]>("/projects"),
        apiClient.get<Invitation[]>("/projects/invitations"),
        apiClient.get<{ canCreateProject: boolean }>("/projects/capabilities"),
      ]);
      setProjects(projectRows);
      setInvitations(invitationRows);
      setCanCreateProject(capabilities.canCreateProject);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void loadData(); }, []);

  async function createProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setFormError(false);
    const data = new FormData(event.currentTarget);
    const form = event.currentTarget;
    try {
      await apiClient.post<Project>("/projects", {
        name: String(data.get("name")),
        address: String(data.get("address")),
        municipality: String(data.get("municipality")),
        plannedEndDate: String(data.get("plannedEndDate")),
      });
      form.reset();
      setShowForm(false);
      await loadData();
    } catch {
      setFormError(true);
    } finally {
      setSaving(false);
    }
  }

  async function acceptInvitation(invitationId: number) {
    setAcceptError(false);
    try {
      await apiClient.post<void>(`/projects/invitations/${invitationId}/accept`);
      await loadData();
    } catch {
      // Show a short message above the list and reload it, instead of replacing the tab with the load error.
      setAcceptError(true);
      await loadData();
    }
  }

  return (
    <section className="projects-page">
      <div className="projects-heading">
        <div>
          <div className="eyebrow">{t("eyebrow")}</div>
          <h1>{t("title")}</h1>
          <p>{t("subtitle")}</p>
        </div>
        {canCreateProject && <div className="projects-heading-actions">
          <button className="button button-primary" type="button" onClick={() => setShowForm((value) => !value)}>
            <span aria-hidden="true">＋</span>{showForm ? t("actions.closeForm") : t("actions.newProject")}
          </button>
        </div>}
      </div>

      {showForm && (
        <form className="project-form-card" onSubmit={(event) => void createProject(event)}>
          <h2 className="project-form-title">{t("create.title")}</h2>
          <div className="project-form-grid">
            <div className="project-field"><label htmlFor="project-name">{t("fields.name")}</label><input id="project-name" name="name" required maxLength={160} /></div>
            <div className="project-field"><label htmlFor="project-municipality">{t("fields.municipality")}</label><input id="project-municipality" name="municipality" required maxLength={120} /></div>
            <div className="project-field full"><label htmlFor="project-address">{t("fields.address")}</label><input id="project-address" name="address" required maxLength={255} /></div>
            <div className="project-field"><label htmlFor="project-end-date">{t("fields.plannedEndDate")}</label><input id="project-end-date" name="plannedEndDate" type="date" required /></div>
          </div>
          {formError && <p className="project-form-error" role="alert">{t("errors.save")}</p>}
          <div className="project-form-actions">
            <button className="button button-secondary" type="button" onClick={() => setShowForm(false)}>{t("actions.cancel")}</button>
            <button className="button button-primary" type="submit" disabled={saving}>{saving ? t("actions.saving") : t("actions.create")}</button>
          </div>
        </form>
      )}

      <div className="projects-tabs" role="tablist" aria-label={t("tabs.label")}>
        <button className={`projects-tab${activeTab === "projects" ? " active" : ""}`} type="button" role="tab" aria-selected={activeTab === "projects"} onClick={() => { setActiveTab("projects"); setAcceptError(false); }}>
          {t("tabs.projects")}<span className="projects-count">{projects.length}</span>
        </button>
        <button className={`projects-tab${activeTab === "invitations" ? " active" : ""}`} type="button" role="tab" aria-selected={activeTab === "invitations"} onClick={() => { setActiveTab("invitations"); setAcceptError(false); }}>
          {t("tabs.invitations")}<span className="projects-count">{invitations.length}</span>
        </button>
      </div>

      {acceptError && activeTab === "invitations" && <p className="project-feedback" role="alert">{t("errors.accept")}</p>}

      {loading ? <div className="project-message">{t("states.loading")}</div> : loadError ? (
        <div className="project-message error" role="alert">{t("errors.load")} <button className="text-link" type="button" onClick={() => void loadData()}>{t("actions.retry")}</button></div>
      ) : activeTab === "projects" ? (
        projects.length === 0 ? <div className="project-empty">{t(canCreateProject ? "states.noProjects" : "states.noProjectsInvited")}</div> :
          <div className="projects-grid">
            {projects.map((project) => (
              <article className="project-card" key={project.id}>
                <div className="project-card-top">
                  <div className="project-card-icon" aria-hidden="true">⌂</div>
                </div>
                <div><h2>{project.name}</h2><p className="project-location">{project.address}, {project.municipality}</p></div>
                <div className="project-card-meta">
                  <span><b aria-hidden="true">◷</b>{t("fields.startDate")}: {project.startDate}</span>
                  <span><b aria-hidden="true">▣</b>{t("fields.plannedEndDate")}: {project.plannedEndDate}</span>
                </div>
                <div className="project-card-footer">
                  <span className="project-role">{t("states.active")}</span>
                  <Link className="project-open-link" to={`/projects/${project.id}`}>{t("actions.viewMembers")} →</Link>
                </div>
              </article>
            ))}
          </div>
      ) : invitations.length === 0 ? <div className="project-empty">{t("states.noInvitations")}</div> : (
        <div className="project-invitations">
          {invitations.map((invitation) => (
            <article className="project-invitation" key={invitation.id}>
              <div className="project-invite-icon" aria-hidden="true">✉</div>
              <div className="project-invitation-copy">
                <strong>{invitation.projectName ?? t("invitation.projectFallback", { id: invitation.projectId })}</strong>
                <span>{t("invitation.role", { role: t(`roles.${invitation.role}`) })}</span>
              </div>
              <button className="button button-primary" type="button" onClick={() => void acceptInvitation(invitation.id)}>{t("actions.accept")}</button>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
