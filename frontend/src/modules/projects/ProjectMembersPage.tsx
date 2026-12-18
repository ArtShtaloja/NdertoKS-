import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ApiError, apiClient } from "../../shared/ApiClient";
import type { Project, ProjectMember, ProjectRole } from "./types";
import "./projects.css";

const roles: ProjectRole[] = ["COMPANY", "ARCHITECT", "WORKER"];
const allRoles: ProjectRole[] = ["OWNER", ...roles];

function getCurrentUserId(): number | null {
  const storedUser = localStorage.getItem("ndertoks_user");
  if (!storedUser) return null;
  try {
    const user = JSON.parse(storedUser) as { id?: unknown };
    return typeof user.id === "number" ? user.id : null;
  } catch {
    return null;
  }
}

export function ProjectMembersPage() {
  const { t, i18n } = useTranslation("projects");
  const { projectId: rawProjectId } = useParams();
  const projectId = Number(rawProjectId);
  const [project, setProject] = useState<Project | null>(null);
  const [members, setMembers] = useState<ProjectMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [feedback, setFeedback] = useState<"" | "sent" | "notFound" | "conflict" | "forbidden" | "error">("");
  const [saving, setSaving] = useState(false);
  const [removingMemberId, setRemovingMemberId] = useState<number | null>(null);
  const [memberQuery, setMemberQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<ProjectRole | "ALL">("ALL");

  async function loadData() {
    setLoading(true);
    setError(false);
    try {
      const [projects, memberRows] = await Promise.all([
        apiClient.get<Project[]>("/projects"),
        apiClient.get<ProjectMember[]>(`/projects/${projectId}/members`),
      ]);
      setProject(projects.find((row) => row.id === projectId) ?? null);
      setMembers(memberRows);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void loadData(); }, [projectId]);

  async function inviteMember(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setSaving(true);
    setFeedback("");
    try {
      await apiClient.post(`/projects/${projectId}/invitations`, {
        email: String(data.get("email")),
        role: String(data.get("role")),
      });
      form.reset();
      setFeedback("sent");
      await loadData();
    } catch (cause) {
      setFeedback(cause instanceof ApiError && cause.status === 404 ? "notFound"
        : cause instanceof ApiError && cause.status === 409 ? "conflict"
        : cause instanceof ApiError && cause.status === 403 ? "forbidden"
        : "error");
    } finally {
      setSaving(false);
    }
  }

  async function removeMember(memberId: number) {
    const member = members.find((row) => row.id === memberId);
    if (!member || !window.confirm(t("members.confirmRemove", { user: member.name }))) return;
    setRemovingMemberId(memberId);
    setFeedback("");
    try {
      await apiClient.delete<void>(`/projects/${projectId}/members/${memberId}`);
      await loadData();
    } catch (cause) {
      setFeedback(cause instanceof ApiError && cause.status === 409 ? "conflict"
        : cause instanceof ApiError && cause.status === 403 ? "forbidden"
        : "error");
    } finally {
      setRemovingMemberId(null);
    }
  }

  if (loading) return <div className="project-members-page project-message">{t("states.loading")}</div>;
  if (error) return <div className="project-members-page project-message error" role="alert">{t("errors.load")} <button className="text-link" type="button" onClick={() => void loadData()}>{t("actions.retry")}</button></div>;
  if (!project) return <div className="project-members-page project-message error">{t("errors.projectNotFound")} <Link className="text-link" to="/projects">{t("actions.backToProjects")}</Link></div>;

  const currentUserId = getCurrentUserId();
  const canManageMembers = members.some((member) =>
    member.userId === currentUserId && member.role === "OWNER" && member.status === "ACTIVE",
  );
  const roleCounts = allRoles;
  const visibleMembers = members.filter((member) => {
    const query = memberQuery.trim().toLocaleLowerCase();
    const matchesQuery = member.name.toLocaleLowerCase().includes(query) || String(member.userId).includes(query);
    return matchesQuery && (roleFilter === "ALL" || member.role === roleFilter);
  });

  return (
    <section className="project-members-page">
      <div className="project-toolbar">
        <Link className="project-back-link" to="/projects">← {t("actions.backToProjects")}</Link>
      </div>
      <div className="team-page-heading">
        <div>
          <div className="eyebrow">{t("members.eyebrow")}</div>
          <h1>{t("members.pageTitle")}</h1>
          <p className="team-project-name">{project.name} <span>·</span> {project.address}, {project.municipality}</p>
        </div>
      </div>

      <div className="team-summary" aria-label={t("members.summaryLabel")}>
        <article className="team-stat team-stat-total">
          <strong>{members.length}</strong>
          <span>{t("members.count", { count: members.length })}</span>
        </article>
        {roleCounts.map((role) => (
          <article className="team-stat" key={role}>
            <strong>{members.filter((member) => member.role === role).length}</strong>
            <span>{t(`roles.${role}`)}</span>
          </article>
        ))}
      </div>

      <div className="project-members-layout">
        <section className="project-panel">
          <div className="project-panel-heading"><h2>{t("members.title")}</h2><span>{t("members.count", { count: members.length })}</span></div>
          <div className="team-member-filters">
            <div className="project-field"><label htmlFor="member-search">{t("members.searchLabel")}</label><input id="member-search" type="search" value={memberQuery} onChange={(event) => setMemberQuery(event.target.value)} placeholder={t("members.searchPlaceholder")} /></div>
            <div className="project-field"><label htmlFor="member-role-filter">{t("members.roleFilterLabel")}</label><select id="member-role-filter" value={roleFilter} onChange={(event) => setRoleFilter(event.target.value as ProjectRole | "ALL")}><option value="ALL">{t("members.allRoles")}</option>{allRoles.map((role) => <option value={role} key={role}>{t(`roles.${role}`)}</option>)}</select></div>
          </div>
          {members.length === 0 ? <div className="project-empty">{t("members.empty")}</div> : visibleMembers.length === 0 ? <div className="project-empty">{t("members.noMatches")}</div> : (
            <div className="project-member-list">
              {visibleMembers.map((member) => (
                <div className="project-member-row" key={member.id}>
                  <span className={`project-member-avatar role-${member.role.toLowerCase()}`} aria-hidden="true">{getInitials(member.name)}</span>
                  <span className="project-member-copy"><strong>{member.name}</strong><span>{t(`membership.${member.status}`)} · {t("members.joined", { date: formatJoinedDate(member.joinedAt, i18n.language) })}</span></span>
                  <span className={`project-role-badge role-${member.role.toLowerCase()}`}>{t(`roles.${member.role}`)}</span>
                  {canManageMembers && member.role !== "OWNER" && member.status === "ACTIVE" && (
                    <button className="button button-secondary" type="button" disabled={removingMemberId === member.id} onClick={() => void removeMember(member.id)}>{removingMemberId === member.id ? t("actions.removing") : t("actions.remove")}</button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {canManageMembers && <section className="project-panel">
          <div className="project-panel-heading"><h2>{t("invite.title")}</h2></div>
          <form onSubmit={(event) => void inviteMember(event)}>
            <p className="project-form-hint">{t("invite.hint")}</p>
            <div className="project-form-grid">
              <div className="project-field full"><label htmlFor="invite-email">{t("fields.email")}</label><input id="invite-email" name="email" type="email" required autoComplete="email" /></div>
              <div className="project-field full"><label htmlFor="invite-role">{t("fields.role")}</label><select id="invite-role" name="role" required defaultValue="COMPANY">{roles.map((role) => <option value={role} key={role}>{t(`roles.${role}`)}</option>)}</select></div>
            </div>
            {feedback && <p className={`project-feedback${feedback === "sent" ? " success" : ""}`} role="status">{feedback === "sent" ? t("invite.sent") : feedback === "notFound" ? t("invite.userNotFound") : feedback === "conflict" ? t("errors.conflict") : feedback === "forbidden" ? t("errors.forbidden") : t("errors.save")}</p>}
            <div className="project-form-actions"><button className="button button-primary" type="submit" disabled={saving}>{saving ? t("actions.saving") : t("actions.sendInvite")}</button></div>
          </form>
        </section>}
      </div>
    </section>
  );
}

function formatJoinedDate(value: string, language: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(language, { year: "numeric", month: "short", day: "numeric" }).format(date);
}

function getInitials(name: string): string {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0] ?? "").join("").toLocaleUpperCase();
}
