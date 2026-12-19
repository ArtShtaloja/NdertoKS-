import { useTranslation } from "react-i18next";
import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import i18n from "../i18n";
import { apiClient } from "../ApiClient";
import { NotificationBell } from "./NotificationBell";
import { GlobalSearch } from "./GlobalSearch";

const navigation = [
  { to: "/", key: "navigation.overview", icon: "▦", end: true },
  { to: "/projects", key: "navigation.projects", icon: "▣" },
  { to: "/phases", key: "navigation.phases", icon: "◷" },
  { to: "/budget", key: "navigation.budget", icon: "€" },
  { to: "/tasks", key: "navigation.tasks", icon: "☷" },
];

interface StoredUser { id?: number; name?: string }
interface UserProject { id: number }
interface UserProjectMember { userId: number; role: string }
interface UserProjectsResponse { projects: UserProject[]; selectedProjectId: number | null }

function getStoredUserName(): string {
  try {
    const value = localStorage.getItem("ndertoks_user");
    if (!value) return "";
    const user = JSON.parse(value) as StoredUser;
    return typeof user.name === "string" ? user.name.trim() : "";
  } catch {
    return "";
  }
}

function getStoredUserId(): number | null {
  try {
    const value = localStorage.getItem("ndertoks_user");
    if (!value) return null;
    const user = JSON.parse(value) as StoredUser;
    return typeof user.id === "number" ? user.id : null;
  } catch {
    return null;
  }
}

function initialsFor(name: string): string {
  const parts = name.trim().split(/\s+/u).filter(Boolean);
  if (parts.length === 0) return "?";
  const first = Array.from(parts[0])[0] ?? "";
  const last = parts.length > 1 ? Array.from(parts[parts.length - 1])[0] ?? "" : Array.from(parts[0])[1] ?? "";
  return `${first}${last}`.toLocaleUpperCase();
}

export function AppShell() {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const selectedProjectId = new URLSearchParams(location.search).get("projectId");
  const scopedNavigation = navigation.map((item) => ({ ...item, to: selectedProjectId && item.to !== "/" ? `${item.to}?projectId=${selectedProjectId}` : item.to }));
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [userRole, setUserRole] = useState("");
  const profileActionsRef = useRef<HTMLDetailsElement>(null);
  const userName = getStoredUserName();
  const userInitials = initialsFor(userName);
  useEffect(() => {
    const closeOnOutsidePointer = (event: PointerEvent) => {
      const menu = profileActionsRef.current;
      if (menu?.open && !menu.contains(event.target as Node)) menu.open = false;
    };
    document.addEventListener("pointerdown", closeOnOutsidePointer);
    return () => document.removeEventListener("pointerdown", closeOnOutsidePointer);
  }, []);
  useEffect(() => {
    let cancelled = false;
    const pathProjectId = location.pathname.match(/^\/projects\/(\d+)/)?.[1];
    const requestedProjectId = Number(selectedProjectId || pathProjectId) || null;
    const userId = getStoredUserId();
    apiClient.get<UserProjectsResponse>("/dashboard/projects").then(async ({ projects, selectedProjectId: preferredId }) => {
      if (cancelled) return;
      const project = projects.find((row) => row.id === requestedProjectId)
        ?? projects.find((row) => row.id === preferredId)
        ?? projects[0];
      if (!project || userId === null) { setUserRole(""); return; }
      const members = await apiClient.get<UserProjectMember[]>(`/projects/${project.id}/members`);
      if (!cancelled) setUserRole(members.find((member) => member.userId === userId)?.role ?? "");
    }).catch(() => { if (!cancelled) setUserRole(""); });
    return () => { cancelled = true; };
  }, [location.pathname, selectedProjectId]);
  const activeItem = navigation.find((item) => item.to === "/"
    ? location.pathname === "/"
    : location.pathname === item.to || location.pathname.startsWith(`${item.to}/`))
    ?? (location.pathname === "/settings" ? { key: "navigation.settings" } : location.pathname === "/calendar" ? { key: "navigation.calendar" } : undefined);

  const toggleLanguage = () => {
    void i18n.changeLanguage(i18n.language === "sq" ? "en" : "sq");
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link className="brand" to="/" aria-label={t("app.name")}>
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 21h18M5 21V8l7-5 7 5v13M9 21v-8h6v8M8 9h.01M16 9h.01" />
            </svg>
          </span>
          <span>{t("app.name")}</span>
        </Link>

        <div className="sidebar-group">
          <div className="nav-label">{t("navigation.workspace")}</div>
          <nav className="side-nav" aria-label={t("navigation.workspace")}>
            {scopedNavigation.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => `nav-item${isActive ? " active" : ""}`}
              >
                <span className="nav-icon" aria-hidden="true">{item.icon}</span>
                <span>{t(item.key)}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="sidebar-group secondary-nav">
          <div className="nav-label">{t("navigation.teamArea")}</div>
          <NavLink className={({ isActive }) => `nav-item${isActive ? " active" : ""}`} to={selectedProjectId ? `/calendar?projectId=${selectedProjectId}` : "/calendar"}><span className="nav-icon">▦</span><span>{t("navigation.calendar")}</span></NavLink>
          <NavLink className={({ isActive }) => `nav-item${isActive ? " active" : ""}`} to="/settings"><span className="nav-icon">⚙</span><span>{t("navigation.settings")}</span></NavLink>
        </div>

        <div className="sidebar-profile">
          <span className="avatar avatar-light">{userInitials}</span>
          <span className="profile-copy"><strong>{userName || t("profile.defaultName")}</strong><small>{userRole ? t(`roles.${userRole}`, { ns: "projects" }) : t("profile.role")}</small></span>
          <details className="profile-actions" ref={profileActionsRef}>
            <summary className="profile-menu" aria-label={t("profile.menu")}>···</summary>
            <div className="profile-actions-menu">
              <Link to="/settings">{t("navigation.settings")}</Link>
              <button type="button" onClick={() => { localStorage.removeItem("ndertoks_token"); localStorage.removeItem("ndertoks_user"); navigate("/login"); }}>{t("auth.signOut")}</button>
            </div>
          </details>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb"><span>{t("app.name")}</span><span className="breadcrumb-separator">/</span><strong>{activeItem ? t(activeItem.key) : t("navigation.overview")}</strong></div>
          <div className="top-actions">
            <button
              className="mobile-menu-button"
              type="button"
              aria-expanded={isMobileMenuOpen}
              aria-controls="mobile-navigation"
              onClick={() => setIsMobileMenuOpen((open) => !open)}
            >
              <span aria-hidden="true">☰</span>
              {isMobileMenuOpen ? t("navigation.closeMenu") : t("navigation.menu")}
            </button>
            <GlobalSearch />
            <NotificationBell />
            <button className="language-button" type="button" onClick={toggleLanguage} aria-label={t("topbar.changeLanguage")}>
              <span>◎</span>{i18n.language === "sq" ? "SQ" : "EN"}
            </button>
            <span className="avatar avatar-blue">{userInitials}</span>
            <button className="sign-out-button" type="button" onClick={() => { localStorage.removeItem("ndertoks_token"); localStorage.removeItem("ndertoks_user"); navigate("/login"); }}>{t("auth.signOut")}</button>
          </div>
        </header>
        {isMobileMenuOpen && (
          <nav className="mobile-navigation" id="mobile-navigation" aria-label={t("navigation.workspace")}>
            {scopedNavigation.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => `nav-item${isActive ? " active" : ""}`}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <span className="nav-icon" aria-hidden="true">{item.icon}</span>
                <span>{t(item.key)}</span>
              </NavLink>
            ))}
          <NavLink className={({ isActive }) => `nav-item${isActive ? " active" : ""}`} to={selectedProjectId ? `/calendar?projectId=${selectedProjectId}` : "/calendar"} onClick={() => setIsMobileMenuOpen(false)}><span className="nav-icon">▦</span><span>{t("navigation.calendar")}</span></NavLink>
          <NavLink className={({ isActive }) => `nav-item${isActive ? " active" : ""}`} to="/settings" onClick={() => setIsMobileMenuOpen(false)}><span className="nav-icon">⚙</span><span>{t("navigation.settings")}</span></NavLink>
          </nav>
        )}
        <div className="page-wrap"><Outlet /></div>
      </main>
    </div>
  );
}
