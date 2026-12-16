import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

type Stat = { label: string; value: string; note: string; icon: string; trend?: string };
type ModuleCard = { key: "projects" | "phases" | "budget" | "tasks"; title: string; description: string; icon: string; path: string; badge: string };
type Phase = { name: string; progress: number; state: string };
type Task = { title: string; owner: string; deadline: string; state: string; tone: "blue" | "amber" | "green" };
type Member = { initials: string; name: string; role: string; tone: string };
type Activity = { initials: string; name: string; action: string; time: string; tone: string };
type DashboardContent = {
  dateLabel: string; intro: string; updated: string; quickTitle: string; quickText: string; quickLink: string;
  project: { tag: string; name: string; description: string; location: string; progress: string; deadline: string };
  stats: Stat[]; modulesTitle: string; modulesHint: string; modules: ModuleCard[];
  progressTitle: string; projectLabel: string; allLink: string; phases: Phase[];
  nextTasksTitle: string; tasks: Task[]; teamTitle: string; members: Member[]; memberCount: string;
  budgetTitle: string; budgetState: string; total: string; spent: string; remaining: string; budgetCategory: string;
  galleryTitle: string; galleryHint: string; gallery: { src: string; title: string; caption: string }[];
  activityTitle: string; activity: Activity[]; footer: string;
};

export function DashboardPage() {
  const { t } = useTranslation();
  const data = t("dashboard", { returnObjects: true }) as DashboardContent;
  let userName = "";
  try {
    const storedUser = localStorage.getItem("ndertoks_user");
    if (storedUser) {
      const user = JSON.parse(storedUser) as { name?: unknown };
      if (typeof user.name === "string") userName = user.name.trim();
    }
  } catch {
    // A missing or invalid local session uses the translated generic greeting.
  }

  return (
    <div className="dashboard-page">
      <div className="welcome-row">
        <div><div className="eyebrow">{data.dateLabel}</div><h1>{t("dashboard.welcome", { name: userName || t("profile.defaultName") })}</h1><p className="welcome-intro">{data.intro}</p></div>
        <div className="welcome-actions"><span className="updated-label">{data.updated}</span><Link className="button button-primary" to="/projects"><span aria-hidden="true">＋</span>{t("dashboard.newProject")}</Link></div>
      </div>

      <div className="hero-project">
        <img src="/photos/pexels-talenareese-10681992.jpg" alt={t("dashboard.heroAlt")} />
        <div className="hero-shade" />
        <div className="hero-content">
          <span className="hero-tag"><i />{data.project.tag}</span>
          <h2>{data.project.name}</h2>
          <p>{data.project.description}</p>
          <div className="hero-meta"><span>⌖ <b>{data.project.location}</b></span><span>▣ <b>{data.project.progress}</b></span><span>◷ <b>{data.project.deadline}</b></span></div>
        </div>
        <Link className="hero-open" to="/projects" aria-label={t("dashboard.openProject")}>↗</Link>
      </div>

      <div className="quick-strip"><div><strong>{data.quickTitle}</strong><span>{data.quickText}</span></div><Link to="/tasks">{data.quickLink}<b> →</b></Link></div>

      <section className="stats-grid" aria-label={t("dashboard.statsTitle")}>
        {data.stats.map((stat) => <article className="stat-card" key={stat.label}>
          <div className="stat-head"><span>{stat.label}</span><span className="stat-icon">{stat.icon}</span></div>
          <div className="stat-value">{stat.value}</div><div className="stat-note">{stat.trend && <b className="positive-trend">{stat.trend} </b>}{stat.note}</div>
        </article>)}
      </section>

      <div className="section-heading"><div><h2>{data.modulesTitle}</h2><p>{data.modulesHint}</p></div><span className="section-count">04 {t("dashboard.modulesCount")}</span></div>
      <section className="modules-grid">
        {data.modules.map((module) => <Link className={`module-card module-${module.key}`} to={module.path} key={module.key}>
          <div className="module-card-top"><span className="module-icon">{module.icon}</span><span className="module-number">{module.badge}</span></div>
          <h3>{module.title}</h3><p>{module.description}</p><span className="module-open">{t("dashboard.openModule")} <b>↗</b></span>
        </Link>)}
      </section>

      <div className="section-heading"><div><h2>{data.progressTitle}</h2><p>{data.projectLabel}</p></div><Link to="/phases" className="text-link">{data.allLink} →</Link></div>
      <section className="dashboard-columns">
        <article className="surface-card phase-card">
          <div className="card-heading"><div><h3>{t("dashboard.phasePlan")}</h3><span>{t("dashboard.phasePlanHint")}</span></div><Link to="/phases" className="more-link">···</Link></div>
          <div className="overall-progress"><div><span>{t("dashboard.overallProgress")}</span><b>64%</b></div><div className="progress-track"><i style={{ width: "64%" }} /></div></div>
          {data.phases.map((phase) => <div className="phase-row" key={phase.name}><span className="phase-name">{phase.name}</span><div className="progress-track"><i style={{ width: `${phase.progress}%` }} /></div><span className={`phase-state ${phase.progress === 100 ? "done" : ""}`}>{phase.state}</span></div>)}
        </article>
        <article className="surface-card task-card">
          <div className="card-heading"><div><h3>{data.nextTasksTitle}</h3><span>{t("dashboard.tasksHint")}</span></div><Link to="/tasks" className="text-link">{data.allLink} →</Link></div>
          {data.tasks.map((task) => <div className="task-row" key={task.title}><span className="task-check" /><div className="task-copy"><b>{task.title}</b><small>{task.owner} · {task.deadline}</small></div><span className={`status-chip ${task.tone}`}>{task.state}</span></div>)}
        </article>
      </section>

      <div className="section-heading compact-heading"><div><h2>{data.teamTitle}</h2><p>{data.memberCount}</p></div><Link to="/projects" className="text-link">{data.allLink} →</Link></div>
      <section className="dashboard-columns lower-columns">
        <article className="surface-card team-card">
          {data.members.map((member) => <div className="member-row" key={member.name}><span className={`avatar ${member.tone}`}>{member.initials}</span><span className="member-copy"><b>{member.name}</b><small>{member.role}</small></span><span className="member-active"><i />{t("dashboard.active")}</span></div>)}
        </article>
        <article className="surface-card budget-card">
          <div className="card-heading"><div><h3>{data.budgetTitle}</h3><span>{t("dashboard.budgetHint")}</span></div><span className="status-chip green">{data.budgetState}</span></div>
          <div className="budget-total">{data.spent}<small> / {data.total}</small></div>
          <div className="budget-track"><i style={{ width: "64%" }} /></div>
          <div className="budget-breakdown"><span><i className="legend-dot spent-dot" />{t("dashboard.spentLabel")}<b>{data.spent}</b></span><span><i className="legend-dot left-dot" />{t("dashboard.remainingLabel")}<b>{data.remaining}</b></span></div>
          <div className="budget-category"><span>{data.budgetCategory}</span><b>64%</b></div>
        </article>
      </section>

      <div className="section-heading"><div><h2>{data.galleryTitle}</h2><p>{data.galleryHint}</p></div><Link to="/projects" className="text-link">{t("dashboard.projectPhotos")} →</Link></div>
      <section className="gallery-grid">
        {data.gallery.map((photo) => <article className="gallery-card" key={photo.src}><img src={photo.src} alt={photo.title} /><div className="gallery-caption"><b>{photo.title}</b><span>{photo.caption}</span></div></article>)}
      </section>

      <div className="section-heading compact-heading"><div><h2>{data.activityTitle}</h2><p>{t("dashboard.activityHint")}</p></div><span className="activity-live"><i />{t("dashboard.liveSample")}</span></div>
      <section className="surface-card activity-card">
        {data.activity.map((entry) => <div className="activity-row" key={`${entry.name}-${entry.time}`}><span className={`avatar ${entry.tone}`}>{entry.initials}</span><p><b>{entry.name}</b> {entry.action}</p><time>{entry.time}</time></div>)}
      </section>
      <p className="dashboard-footer">{data.footer}</p>
    </div>
  );
}
