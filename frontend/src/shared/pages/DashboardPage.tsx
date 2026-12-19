import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router-dom";
import { apiClient } from "../ApiClient";
import { calculateBudgetPercent } from "./dashboardLogic";

interface Project { id: number; name: string; address: string; municipality: string; description: string; status: string; startDate: string; plannedEndDate: string; progress: number; progressChange: number | null; updatedAt: string; lastOpenedAt: string | null }
interface Photo { id: number; title: string; uploadedAt: string; contentUrl: string }
interface DashboardProject extends Project { role: string; coverPhoto: Photo | null }
interface Member { id: number; userId: number; name: string; role: string; status: string }
interface PhaseRow { id: number; name: string; order: number; status: string; plannedStart: string; plannedEnd: string; total: number; done: number; open: number; overdue: number; progress: number }
interface Task { id: number; phaseId: number; phaseName: string; title: string; description: string; deadline: string; status: string; type: string; assigneeId: number | null; assigneeName: string | null; overdue: boolean }
interface Budget { planned: number; spent: number; remaining: number }
interface Activity { id: number; type: string; phaseName: string | null; createdAt: string }
interface DashboardData { project: DashboardProject; phases: PhaseRow[]; tasks: Task[]; members: Member[]; budget: Budget | null; photos: Photo[]; activity: Activity[] }
interface ProjectListResponse { projects: Project[]; selectedProjectId: number | null; hasStoredSelection: boolean }

const tones = ["avatar-blue", "avatar-pink", "avatar-violet", "avatar-green"];

function initials(name: string): string { return name.trim().split(/\s+/u).slice(0, 2).map((part) => Array.from(part)[0] ?? "").join("").toLocaleUpperCase(); }
function projectStatus(status: string): "completed" | "active" | "pending" { return status.toLocaleLowerCase() === "completed" ? "completed" : status.toLocaleLowerCase() === "pending" ? "pending" : "active"; }
function formatActivityTime(value: string, locale: string, today: string, yesterday: string): string {
  const date = new Date(value);
  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startDate = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const daysAgo = Math.round((startToday - startDate) / 86400000);
  const time = new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit" }).format(date);
  const dayLabel = daysAgo === 0 ? today : daysAgo === 1 ? yesterday : new Intl.DateTimeFormat(locale, { day: "numeric", month: "short" }).format(date);
  return `${dayLabel} · ${time}`;
}

export function DashboardPage() {
  const { t, i18n } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [projects, setProjects] = useState<Project[]>([]);
  const [selected, setSelected] = useState<Project | null>(null);
  const [data, setData] = useState<DashboardData | null>(null);
  const [photoUrls, setPhotoUrls] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [activeOption, setActiveOption] = useState(0);
  const [canCreateProject, setCanCreateProject] = useState(false);
  const switcherRef = useRef<HTMLDivElement>(null);
  const locale = i18n.resolvedLanguage === "sq" ? "sq-AL" : "en-GB";
  const number = useMemo(() => new Intl.NumberFormat(locale), [locale]);
  const money = useMemo(() => new Intl.NumberFormat(locale, { style: "currency", currency: "EUR", maximumFractionDigits: 0 }), [locale]);
  const percent = (value: number) => `${number.format(value)}%`;
  const urlProjectId = Number(searchParams.get("projectId")) || undefined;

  const loadProject = useCallback(async (project: Project) => {
    setSelected(project); setData(null); setLoading(true); setFailed(false);
    setSearchParams({ projectId: String(project.id) }, { replace: true });
    try {
      const dashboard = await apiClient.get<DashboardData>(`/dashboard?projectId=${project.id}`);
      setSelected(dashboard.project);
      setData(dashboard);
    } catch {
      setFailed(true);
    } finally { setLoading(false); }
  }, [setSearchParams]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all([
      apiClient.get<ProjectListResponse>("/dashboard/projects"),
      apiClient.get<{ canCreateProject: boolean }>("/projects/capabilities"),
    ]).then(([{ projects: rows, selectedProjectId, hasStoredSelection }, capabilities]) => {
      if (cancelled) return;
      setCanCreateProject(capabilities.canCreateProject);
      setProjects(rows);
      if (!rows.length) { setSelected(null); setLoading(false); return; }
      const preferred = (hasStoredSelection ? rows.find((row) => row.id === selectedProjectId) : undefined)
        ?? (!hasStoredSelection && urlProjectId ? rows.find((row) => row.id === urlProjectId) : undefined)
        ?? rows.find((row) => row.id === selectedProjectId)
        ?? rows[0];
      if (!preferred) { setSelected(null); setLoading(false); return; }
      void loadProject(preferred);
    }).catch(() => { if (!cancelled) { setFailed(true); setLoading(false); } });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!switcherOpen) return;
    const onPointerDown = (event: PointerEvent) => { if (!switcherRef.current?.contains(event.target as Node)) setSwitcherOpen(false); };
    const onKeyDown = (event: globalThis.KeyboardEvent) => { if (event.key === "Escape") setSwitcherOpen(false); };
    document.addEventListener("pointerdown", onPointerDown); document.addEventListener("keydown", onKeyDown);
    return () => { document.removeEventListener("pointerdown", onPointerDown); document.removeEventListener("keydown", onKeyDown); };
  }, [switcherOpen]);

  useEffect(() => {
    if (!data) { setPhotoUrls({}); return; }
    let cancelled = false;
    const createdUrls: string[] = [];
    const photos = [data.project.coverPhoto, ...data.photos].filter((photo): photo is Photo => photo !== null);
    void Promise.all(photos.map(async (photo) => {
      try {
        const objectUrl = URL.createObjectURL(await apiClient.getBlob(photo.contentUrl));
        createdUrls.push(objectUrl);
        return [photo.id, objectUrl] as const;
      } catch { return null; }
    })).then((entries) => {
      if (cancelled) { createdUrls.forEach((url) => URL.revokeObjectURL(url)); return; }
      setPhotoUrls(Object.fromEntries(entries.filter((entry): entry is readonly [number, string] => entry !== null)));
    });
    return () => { cancelled = true; createdUrls.forEach((url) => URL.revokeObjectURL(url)); };
  }, [data]);

  const phases = data?.phases ?? [];
  const overall = data?.project.progress ?? 0;
  const openTasks = data?.tasks.filter((task) => task.status !== "DONE") ?? [];
  const thisWeek = new Date(); thisWeek.setDate(thisWeek.getDate() + 7);
  const dueThisWeek = openTasks.filter((task) => task.deadline >= new Date().toISOString().slice(0, 10) && task.deadline <= thisWeek.toISOString().slice(0, 10)).length;
  const activePhase = phases.find((phase) => phase.status === "IN_PROGRESS");
  const status = selected ? projectStatus(selected.status) : "pending";
  const base = (path: string) => selected ? path === "/projects" ? `/projects/${selected.id}` : `${path}?projectId=${selected.id}` : path;
  const filteredProjects = projects.filter((project) => `${project.name} ${project.municipality} ${project.address}`.toLocaleLowerCase().includes(search.toLocaleLowerCase()));
  const options = filteredProjects;
  const projectProgress = (project: Project) => project.progress;

  function onSwitcherKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault(); setActiveOption((index) => (index + (event.key === "ArrowDown" ? 1 : -1) + options.length) % options.length);
    } else if (event.key === "Enter" && options[activeOption]) { event.preventDefault(); void loadProject(options[activeOption]); setSwitcherOpen(false); }
  }

  let userName = "";
  try { const user = JSON.parse(localStorage.getItem("ndertoks_user") ?? "{}") as { name?: string }; userName = user.name?.trim() ?? ""; } catch { /* Keep the translated account greeting. */ }

  if (loading && !selected) return <div className="dashboard-page"><div className="dashboard-loading" aria-label={t("dashboard.loading")}><div className="hero-project" /><section className="stats-grid">{[0, 1, 2, 3].map((item) => <article className="stat-card dashboard-skeleton" key={item} />)}</section></div></div>;
  if (failed && !selected) return <div className="dashboard-page"><div className="dashboard-empty"><h2>{t("dashboard.errorTitle")}</h2><p>{t("dashboard.errorText")}</p><button className="button button-primary" onClick={() => window.location.reload()}>{t("dashboard.retry")}</button></div></div>;
  if (!projects.length && !loading) return <div className="dashboard-page"><div className="welcome-row"><div><div className="eyebrow">{t("dashboard.dateLabel")}</div><h1>{t("dashboard.welcome", { name: userName || t("profile.defaultName") })}</h1></div></div><div className="dashboard-empty"><span className="dashboard-empty-icon" aria-hidden="true">▣</span><h2>{t(canCreateProject ? "dashboard.emptyTitle" : "dashboard.invitedEmptyTitle")}</h2><p>{t(canCreateProject ? "dashboard.emptyText" : "dashboard.invitedEmptyText")}</p>{canCreateProject && <Link className="button button-primary" to="/projects">＋ {t("dashboard.createFirst")}</Link>}</div></div>;

  if (failed && selected) return <div className="dashboard-page"><div className="dashboard-empty"><h2>{t("dashboard.errorTitle")}</h2><p>{t("dashboard.errorText")}</p><button className="button button-primary" onClick={() => void loadProject(selected)}>{t("dashboard.retry")}</button></div></div>;
  if (!selected || !data) return <div className="dashboard-page" aria-label={t("dashboard.loading")}><div className="welcome-row"><div className="dashboard-skeleton dashboard-skeleton-heading" /></div><div className="hero-project dashboard-skeleton" /><div className="quick-strip dashboard-skeleton" /><section className="stats-grid">{[0, 1, 2, 3].map((item) => <article className="stat-card dashboard-skeleton" key={item} />)}</section><section className="modules-grid">{[0, 1, 2, 3].map((item) => <article className="module-card dashboard-skeleton" key={item} />)}</section><section className="dashboard-columns"><article className="surface-card dashboard-skeleton" /><article className="surface-card dashboard-skeleton" /></section></div>;

  const currentWeekLabel = new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long" }).format(new Date());
  const projectLocation = [selected.municipality, selected.address].filter(Boolean).join(", ") || t("dashboard.noLocation");
  const deadline = selected.plannedEndDate ? new Intl.DateTimeFormat(locale, { day: "2-digit", month: "short", year: "numeric" }).format(new Date(`${selected.plannedEndDate}T00:00:00`)) : t("dashboard.noDeadline");
  const budgetTotal = data.budget?.planned ?? 0;
  const budgetSpent = data.budget?.spent ?? 0;
  const budgetVisible = data.budget !== null;
  const remaining = Math.max(0, budgetTotal - budgetSpent);
  const budgetPercent = calculateBudgetPercent(budgetSpent, budgetTotal);
  const upcomingTasks = [...openTasks].sort((a, b) => a.deadline.localeCompare(b.deadline)).slice(0, 3);
  const activeMembers = data.members;

  return <div className="dashboard-page">
    <div className="welcome-row"><div><div className="eyebrow">{currentWeekLabel}</div><h1>{t("dashboard.welcome", { name: userName || t("profile.defaultName") })}</h1><p className="welcome-intro">{t("dashboard.intro")}</p></div><div className="welcome-actions"><span className="updated-label">{t("dashboard.updated")}</span>{canCreateProject && <Link className="button button-primary" to="/projects"><span aria-hidden="true">＋</span>{t("dashboard.newProject")}</Link>}</div></div>
    {projects.length > 1 && <div className="dashboard-switcher" ref={switcherRef} onKeyDown={onSwitcherKeyDown}>
      <button type="button" className="dashboard-switcher-trigger" aria-haspopup="listbox" aria-expanded={switcherOpen} onClick={() => { setSwitcherOpen((open) => !open); setSearch(""); setActiveOption(0); }} title={selected.name}><span>{t("dashboard.selectedProject")}</span><strong>{selected.name}</strong><span aria-hidden="true">⌄</span></button>
      {switcherOpen && <div className="dashboard-switcher-popover" role="listbox" aria-label={t("dashboard.chooseProject")}>
        {projects.length > 6 && <input autoFocus className="dashboard-switcher-search" type="search" value={search} onChange={(event) => { setSearch(event.target.value); setActiveOption(0); }} placeholder={t("dashboard.searchProjects")} aria-label={t("dashboard.searchProjects")} />}
        {options.map((project, index) => <button type="button" role="option" aria-selected={project.id === selected.id} className={`dashboard-project-option${project.id === selected.id ? " selected" : ""}`} key={project.id} onMouseEnter={() => setActiveOption(index)} onClick={() => { void loadProject(project); setSwitcherOpen(false); }}><span className="dashboard-option-main"><strong title={project.name}>{project.name}</strong><small>{[project.municipality, project.address].filter(Boolean).join(", ") || t("dashboard.noLocation")}</small></span><span className={`status-chip ${projectStatus(project.status)}`}>{t(`dashboard.status.${projectStatus(project.status)}`)}</span><span className="dashboard-option-progress"><i style={{ width: `${projectProgress(project)}%` }} /></span><small>{percent(projectProgress(project))}</small>{project.id === selected.id && <b aria-label={t("dashboard.currentProject")}>✓</b>}</button>)}
        {canCreateProject && <Link className="dashboard-switcher-create" to="/projects">＋ {t("dashboard.newProject")}</Link>}
      </div>}
    </div>}
    <div className={`hero-project${data.project.coverPhoto ? "" : " dashboard-hero-fallback"}`}>{data.project.coverPhoto && photoUrls[data.project.coverPhoto.id] && <img src={photoUrls[data.project.coverPhoto.id]} alt={t("dashboard.heroAlt")} />}<div className="hero-shade" /><div className="hero-content"><span className="hero-tag"><i />{t(`dashboard.status.${status}`)}</span><h2 title={selected.name}>{selected.name}</h2><p>{selected.description || t("dashboard.projectDescription")}</p><div className="hero-meta"><span>⌖ <b>{projectLocation}</b></span><span>◧ <b>{t("dashboard.progressLabel", { value: percent(overall) })}</b></span><span>◷ <b>{t("dashboard.deadlineLabel", { value: deadline })}</b></span></div></div><Link className="hero-open" to={base("/projects")} aria-label={t("dashboard.openProject")}>↗</Link></div>
    <div className="quick-strip"><div><strong>{t("dashboard.quickTitle")}</strong><span>{t("dashboard.quickText")}</span></div><Link to={base("/tasks")}>{t("dashboard.quickLink")}<b> →</b></Link></div>
    <section className="stats-grid" aria-label={t("dashboard.statsTitle")}>
      <article className="stat-card"><div className="stat-head"><span>{t("dashboard.kpi.progress")}</span><span className="stat-icon">◉</span></div><div className="stat-value">{percent(overall)}</div><div className="stat-note">{data.project.progressChange === null ? t("dashboard.kpi.progressChangeUnavailable") : <><b className={data.project.progressChange >= 0 ? "positive-trend" : "negative-trend"}>{data.project.progressChange > 0 ? "+" : ""}{percent(data.project.progressChange)} </b>{t("dashboard.kpi.progressChange")}</>}</div></article>
      <article className="stat-card"><div className="stat-head"><span>{t("dashboard.kpi.phase")}</span><span className="stat-icon">◷</span></div><div className="stat-value">{number.format(phases.filter((row) => row.status === "APPROVED").length)} {t("dashboard.of")} {number.format(phases.length)}</div><div className="stat-note">{activePhase?.name ?? t("dashboard.noActivePhase")}</div></article>
      <article className="stat-card"><div className="stat-head"><span>{t("dashboard.kpi.budget")}</span><span className="stat-icon">€</span></div><div className="stat-value">{budgetVisible ? money.format(budgetSpent / 100) : t("dashboard.restricted")}</div><div className="stat-note">{budgetVisible ? t("dashboard.outOf", { amount: money.format(budgetTotal / 100) }) : t("dashboard.budgetRestricted")}</div></article>
      <article className="stat-card"><div className="stat-head"><span>{t("dashboard.kpi.tasks")}</span><span className="stat-icon">☷</span></div><div className="stat-value">{number.format(openTasks.length)}</div><div className="stat-note">{t("dashboard.dueThisWeek", { count: dueThisWeek })}</div></article>
    </section>
    <div className="section-heading"><div><h2>{t("dashboard.modulesTitle")}</h2><p>{t("dashboard.modulesHint")}</p></div><span className="section-count">04 {t("dashboard.modulesCount")}</span></div>
    <section className="modules-grid">{([ ["projects", "▣", "/projects"], ["phases", "◷", "/phases"], ["budget", "€", "/budget"], ["tasks", "☷", "/tasks"] ] as const).map(([key, icon, path], index) => <Link className={`module-card module-${key}`} to={base(path)} key={key}><div className="module-card-top"><span className="module-icon">{icon}</span><span className="module-number">0{index + 1}</span></div><h3>{t(`dashboard.modules.${key}.title`)}</h3><p>{t(`dashboard.modules.${key}.description`)}</p><span className="module-open">{t("dashboard.openModule")} <b>↗</b></span></Link>)}</section>
    <div className="section-heading"><div><h2>{t("dashboard.progressTitle")}</h2><p>{t("dashboard.projectLabel", { name: selected.name })}</p></div><Link to={base("/phases")} className="text-link">{t("dashboard.allLink")} →</Link></div>
    <section className="dashboard-columns"><article className="surface-card phase-card"><div className="card-heading"><div><h3>{t("dashboard.phasePlan")}</h3><span>{t("dashboard.phasePlanHint")}</span></div><Link to={base("/phases")} className="more-link">···</Link></div><div className="overall-progress"><div><span>{t("dashboard.overallProgress")}</span><b>{percent(overall)}</b></div><div className="progress-track"><i style={{ width: `${overall}%` }} /></div></div>{phases.map((item) => <div className="phase-row" key={item.id}><span className="phase-name" title={item.name}>{item.name}</span><div className="progress-track"><i style={{ width: `${item.progress}%` }} /></div><span className={`phase-state ${item.status === "APPROVED" ? "done" : ""}`}>{t(`dashboard.phaseStatus.${item.status}`)}</span></div>)}{!phases.length && <p className="dashboard-inline-empty">{t("dashboard.noPhases")}</p>}</article>
    <article className="surface-card task-card"><div className="card-heading"><div><h3>{t("dashboard.nextTasksTitle")}</h3><span>{t("dashboard.tasksHint")}</span></div><Link to={base("/tasks")} className="text-link">{t("dashboard.allLink")} →</Link></div>{upcomingTasks.map((task) => <div className="task-row" key={task.id}><span className="task-check" /><div className="task-copy"><b>{task.title}</b><small>{task.assigneeName ?? t("dashboard.unassigned")} · {new Intl.DateTimeFormat(locale, { day: "numeric", month: "short" }).format(new Date(`${task.deadline}T00:00:00`))}</small></div><span className={`status-chip ${task.overdue ? "amber" : task.status === "IN_PROGRESS" ? "blue" : "green"}`}>{task.type === "CORRECTION" ? t("dashboard.correction") : task.overdue ? t("dashboard.overdue") : t(`dashboard.taskStatus.${task.status}`)}</span></div>)}{!upcomingTasks.length && <p className="dashboard-inline-empty">{t("dashboard.noTasks")}</p>}</article></section>
    <div className="section-heading compact-heading"><div><h2>{t("dashboard.teamTitle")}</h2><p>{t("dashboard.memberCount", { count: activeMembers.length })}</p></div><Link to={base("/projects")} className="text-link">{t("dashboard.allLink")} →</Link></div>
    <section className="dashboard-columns lower-columns"><article className="surface-card team-card">{activeMembers.slice(0, 5).map((member, index) => <div className="member-row" key={member.id}><span className={`avatar ${tones[index % tones.length]}`}>{initials(member.name)}</span><span className="member-copy"><b>{member.name}</b><small>{t(`dashboard.roles.${member.role}`, { defaultValue: member.role })}</small></span><span className="member-active"><i />{t("dashboard.active")}</span></div>)}{!activeMembers.length && <p className="dashboard-inline-empty">{t("dashboard.noMembers")}</p>}</article>
    <article className="surface-card budget-card">{budgetVisible ? <><div className="card-heading"><div><h3>{t("dashboard.budgetTitle")}</h3><span>{t("dashboard.budgetHint")}</span></div><span className={`status-chip ${budgetSpent > budgetTotal ? "amber" : "green"}`}>{t(budgetSpent > budgetTotal ? "dashboard.overBudget" : "dashboard.withinBudget")}</span></div><div className="budget-total">{money.format(budgetSpent / 100)}<small> / {money.format(budgetTotal / 100)}</small></div><div className="budget-track"><i style={{ width: `${budgetPercent}%` }} /></div><div className="budget-breakdown"><span><i className="legend-dot spent-dot" />{t("dashboard.spentLabel")}<b>{money.format(budgetSpent / 100)}</b></span><span><i className="legend-dot left-dot" />{t("dashboard.remainingLabel")}<b>{money.format(remaining / 100)}</b></span></div><div className="budget-category"><span>{t("dashboard.budgetUsed")}</span><b>{percent(budgetPercent)}</b></div></> : <><div className="card-heading"><div><h3>{t("dashboard.budgetTitle")}</h3><span>{t("dashboard.budgetHint")}</span></div></div><p className="dashboard-inline-empty">{t("dashboard.budgetRestricted")}</p></>}</article></section>
    <div className="section-heading"><div><h2>{t("dashboard.galleryTitle")}</h2><p>{t("dashboard.galleryHint")}</p></div><Link to={base("/projects")} className="text-link">{t("dashboard.projectPhotos")} →</Link></div>{data.photos.length ? <section className="gallery-grid">{data.photos.map((photo) => <article className="gallery-card" key={photo.id}>{photoUrls[photo.id] && <img src={photoUrls[photo.id]} alt={photo.title} />}<div className="gallery-caption"><b>{photo.title}</b><span>{new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric" }).format(new Date(photo.uploadedAt))}</span></div></article>)}</section> : <div className="dashboard-inline-empty">{t("dashboard.noPhotos")}</div>}
    <div className="section-heading compact-heading"><div><h2>{t("dashboard.activityTitle")}</h2><p>{t("dashboard.activityHint")}</p></div><span className="activity-live"><i />{data.activity.length ? t("dashboard.activityLive") : t("dashboard.activityEmpty")}</span></div><section className="surface-card activity-card">{data.activity.map((entry, index) => <div className="activity-row" key={entry.id}><span className={`avatar ${tones[index % tones.length]}`}>{initials(selected.name)}</span><p><b>{selected.name}</b> {t(`dashboard.activityEvents.${entry.type}`, { phase: entry.phaseName ?? "" })}</p><time>{formatActivityTime(entry.createdAt, locale, t("dashboard.today"), t("dashboard.yesterday"))}</time></div>)}{!data.activity.length && <p className="dashboard-inline-empty">{t("dashboard.noActivity")}</p>}</section><p className="dashboard-footer">{t("dashboard.footer")}</p>
  </div>;
}
