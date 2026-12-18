import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router-dom";
import { apiClient } from "../ApiClient";
import "./global-search.css";

type SearchCategory = "project" | "phase" | "task" | "expense";

interface SearchResult {
  id: string;
  category: SearchCategory;
  title: string;
  detail: string;
  href: string;
  terms: string;
}

interface ProjectRow {
  id: number;
  name: string;
  address: string;
  municipality: string;
  startDate?: string;
  plannedEndDate?: string;
}

interface PhaseRow {
  id: number;
  name: string;
  status: string;
  plannedStart?: string;
  plannedEnd?: string;
}

interface ProjectOverview {
  phases: Array<{ phase: PhaseRow }>;
}

interface TaskRow {
  id: number;
  phaseId: number;
  title: string;
  description: string;
  status: string;
  deadline: string;
  assigneeId: number | null;
}

interface ExpenseRow {
  id: number;
  phaseId: number;
  amountCents: number;
  category: string;
  description: string;
  status: string;
  date: string;
}

interface SearchMember {
  userId: number;
  name: string;
}

interface ProjectIndex {
  project: ProjectRow;
  phases: PhaseRow[];
  members: SearchMember[];
}

const normalize = (value: string): string => value
  .normalize("NFD")
  .replace(/\p{Diacritic}/gu, "")
  .toLocaleLowerCase();

async function fetchSearchIndex(
  translate: (key: string) => string,
  language: string,
  selectedProjectId?: number,
): Promise<SearchResult[]> {
  const accessibleProjects = await apiClient.get<ProjectRow[]>("/projects");
  const projects = selectedProjectId ? accessibleProjects.filter((project) => project.id === selectedProjectId) : accessibleProjects;
  const projectIndexes = await Promise.all(projects.map(async (project): Promise<ProjectIndex> => {
    const [overview, members] = await Promise.all([
      apiClient.get<ProjectOverview>(`/phases?projectId=${project.id}`).catch(() => ({ phases: [] })),
      apiClient.get<SearchMember[]>(`/projects/${project.id}/members`).catch(() => []),
    ]);
    return { project, phases: overview.phases.map((item) => item.phase), members };
  }));

  const phaseRows = projectIndexes.flatMap(({ project, phases }) =>
    phases.map((phase) => ({ project, phase })),
  );
  const [taskGroups, expenseGroups] = await Promise.all([
    Promise.all(phaseRows.map(async ({ project, phase }) => {
      try {
        const tasks = await apiClient.get<TaskRow[]>(`/tasks?phaseId=${phase.id}`);
        const members = projectIndexes.find((item) => item.project.id === project.id)?.members ?? [];
        const memberNames = new Map(members.map((member) => [member.userId, member.name]));
        return tasks.map((task): SearchResult => {
          const assigneeName = task.assigneeId === null ? "" : memberNames.get(task.assigneeId) ?? "";
          return {
            id: `task-${task.id}`,
            category: "task",
            title: task.title,
            detail: [project.name, phase.name, translate(`search.status.${task.status}`), assigneeName].filter(Boolean).join(" · "),
            href: `/tasks?phaseId=${phase.id}&projectId=${project.id}`,
            terms: `${task.id} ${task.title} ${task.description} ${task.status} ${task.deadline} ${task.assigneeId ?? ""} ${assigneeName} ${phase.name} ${project.name} ${translate("search.categories.task")}`,
          };
        });
      } catch {
        return [];
      }
    })),
    Promise.all(projectIndexes.map(async ({ project, phases }) => {
      try {
        const expenses = await apiClient.get<ExpenseRow[]>(`/budget/projects/${project.id}/expenses`);
        const phaseNames = new Map(phases.map((phase) => [phase.id, phase.name]));
        return expenses.map((expense): SearchResult => {
          const phaseName = phaseNames.get(expense.phaseId) ?? "";
          const amount = new Intl.NumberFormat(language, { style: "currency", currency: "EUR" })
            .format(expense.amountCents / 100);
          const title = expense.description || expense.category;
          const detail = [project.name, phaseName, amount, translate(`search.status.${expense.status}`)]
            .filter(Boolean).join(" · ");
          return {
            id: `expense-${expense.id}`,
            category: "expense",
            title,
            detail,
            href: `/budget?projectId=${project.id}`,
            terms: `${expense.id} ${title} ${expense.category} ${expense.status} ${expense.date} ${phaseName} ${project.name} ${translate("search.categories.expense")}`,
          };
        });
      } catch {
        return [];
      }
    })),
  ]);

  const projectResults = projectIndexes.map(({ project }): SearchResult => ({
    id: `project-${project.id}`,
    category: "project",
    title: project.name,
    detail: `${project.address}, ${project.municipality}`,
    href: `/projects/${project.id}`,
    terms: `${project.id} ${project.name} ${project.address} ${project.municipality} ${project.startDate ?? ""} ${project.plannedEndDate ?? ""} ${translate("search.categories.project")}`,
  }));
  const phaseResults = phaseRows.map(({ project, phase }): SearchResult => ({
    id: `phase-${phase.id}`,
    category: "phase",
    title: phase.name,
    detail: `${project.name} · ${translate(`search.status.${phase.status}`)}`,
    href: `/phases/${phase.id}`,
    terms: `${phase.id} ${phase.name} ${phase.status} ${phase.plannedStart ?? ""} ${phase.plannedEnd ?? ""} ${project.name} ${translate("search.categories.phase")}`,
  }));

  return [...projectResults, ...phaseResults, ...taskGroups.flat(), ...expenseGroups.flat()];
}

export function GlobalSearch() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const selectedProjectId = Number(new URLSearchParams(location.search).get("projectId")) || undefined;
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [activeResult, setActiveResult] = useState(0);
  useEffect(() => {
    function handleShortcut(event: globalThis.KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLocaleLowerCase() === "k") {
        event.preventDefault();
        setOpen((current) => !current);
      } else if (event.key === "Escape") {
        setOpen(false);
      }
    }
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    setQuery("");
    setActiveResult(0);
    setLoading(true);
    setLoadError(false);
    let cancelled = false;
    void fetchSearchIndex(t, i18n.resolvedLanguage ?? i18n.language, selectedProjectId)
      .then((rows) => { if (!cancelled) setIndex(rows); })
      .catch(() => { if (!cancelled) setLoadError(true); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [i18n.language, i18n.resolvedLanguage, location.search, open, reloadKey, selectedProjectId, t]);

  const results = useMemo(() => {
    const normalizedQuery = normalize(query.trim());
    if (!normalizedQuery) return [];
    const queryTerms = normalizedQuery.split(/\s+/u).filter(Boolean);
    return index
      .filter((item) => {
        const searchable = normalize(`${item.title} ${item.detail} ${item.terms}`);
        return queryTerms.every((term) => searchable.includes(term));
      })
      .sort((left, right) => {
        const leftRank = normalize(left.title).startsWith(normalizedQuery) ? 0 : 1;
        const rightRank = normalize(right.title).startsWith(normalizedQuery) ? 0 : 1;
        return leftRank - rightRank || left.title.localeCompare(right.title);
      })
      .slice(0, 12);
  }, [index, query]);

  function openResult(result: SearchResult) {
    setOpen(false);
    navigate(result.href);
  }

  function handleInputKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (!results.length) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveResult((index) => (index + 1) % results.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveResult((index) => (index - 1 + results.length) % results.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      openResult(results[activeResult] ?? results[0]);
    }
  }

  return (
    <>
      <button className="search-field" type="button" onClick={() => setOpen(true)} aria-haspopup="dialog">
        <span aria-hidden="true">⌕</span><span>{t("topbar.search")}</span>
      </button>
      {open && (
        <div className="global-search-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}>
          <section className="global-search-dialog" role="dialog" aria-modal="true" aria-labelledby="global-search-title">
            <div className="global-search-heading">
              <h2 id="global-search-title">{t("search.title")}</h2>
              <button className="global-search-close" type="button" onClick={() => setOpen(false)} aria-label={t("search.close")}>×</button>
            </div>
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(event) => { setQuery(event.target.value); setActiveResult(0); }}
              onKeyDown={handleInputKeyDown}
              placeholder={t("search.placeholder")}
              aria-label={t("search.placeholder")}
            />
            {loading ? <p className="global-search-state" role="status" aria-live="polite">{t("search.loading")}</p>
              : loadError ? <div className="global-search-state error" role="alert">{t("search.error")} <button type="button" onClick={() => setReloadKey((key) => key + 1)}>{t("search.retry")}</button></div>
              : !query.trim() ? <p className="global-search-state" aria-live="polite">{t("search.hint")}</p>
              : results.length === 0 ? <p className="global-search-state" role="status" aria-live="polite">{t("search.empty")}</p>
              : <ul className="global-search-results">{results.map((result, index) => (
                <li key={result.id}>
                  <button className={activeResult === index ? "active" : ""} type="button" onMouseEnter={() => setActiveResult(index)} onClick={() => openResult(result)}>
                    <span className={`global-search-kind ${result.category}`}>{t(`search.categories.${result.category}`)}</span>
                    <strong>{result.title}</strong>
                    <small>{result.detail}</small>
                  </button>
                </li>
              ))}</ul>}
            <div className="global-search-footer"><span>{t("search.scope")}</span></div>
          </section>
        </div>
      )}
    </>
  );
}
