import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { apiClient } from "../../shared/ApiClient";
import { eventTypes } from "./eventTypes";
import type { CalendarEvent, CalendarEventType, CalendarView } from "./types";
import "./calendar.css";
import "./calendar-interactions.css";

interface ProjectResponse { id: number; name: string }
interface MemberResponse { id: number; userId: number; name: string; status: string; projectId: number }
interface PhaseResponse { phases: Array<{ phase: { id: number; name: string; status: string; plannedStart: string; plannedEnd: string } }> }
interface TaskResponse { id: number; phaseId: number; title: string; description: string; deadline: string; status: string; assigneeId: number | null }
interface ExpenseResponse { id: number; phaseId: number; category: string; date: string; description: string; status: string }
interface CalendarFilters { types: Record<CalendarEventType, boolean>; projectId: string; memberId: string; onlyMine: boolean; search: string }

const typeDefaults: Record<CalendarEventType, boolean> = { TASK: true, PHASE: true, PAYMENT: true, INSPECTION: true, MEETING: true, DELIVERY: true, ABSENCE: true };
const weekdayIndices = [0, 1, 2, 3, 4, 5, 6];
const initialFilters = (projectId: string | null): CalendarFilters => ({ types: typeDefaults, projectId: projectId ?? "", memberId: "", onlyMine: false, search: "" });
const STORAGE_KEY = "ndertoks_calendar_events_v1";

function dayKey(date: Date): string { return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`; }
function dateFromKey(value: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/u.test(value)) return new Date(value);
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}
function startOfWeek(date: Date): Date { const result = new Date(date.getFullYear(), date.getMonth(), date.getDate()); result.setDate(result.getDate() - ((result.getDay() + 6) % 7)); return result; }
function dateLabel(date: Date): string { if (Number.isNaN(date.getTime())) return "—"; return `${String(date.getDate()).padStart(2, "0")}.${String(date.getMonth() + 1).padStart(2, "0")}.${date.getFullYear()}`; }
function dateInput(value: string): string { const date = new Date(value); return Number.isNaN(date.getTime()) ? "" : dayKey(date); }
function timeLabel(value: string): string { return new Intl.DateTimeFormat("sq-AL", { hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(value)); }
function monthLabel(date: Date, locale: string): string { return new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }).format(date); }
function localDateTime(date: string, time: string): string { return new Date(`${date}T${time || "00:00"}`).toISOString(); }
function sameDay(a: string, b: string): boolean { return dateInput(a) === dateInput(b); }
function normalize(value: string): string { return value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase(); }
function eventEnd(event: CalendarEvent): Date { return new Date(event.end || event.start); }
function eventStart(event: CalendarEvent): Date { return new Date(event.start); }
function overlaps(a: CalendarEvent, b: CalendarEvent): boolean { return eventStart(a) < eventEnd(b) && eventStart(b) < eventEnd(a); }
function expandRecurring(event: CalendarEvent, rangeStart: Date, rangeEnd: Date): CalendarEvent[] {
  if (event.repeat === "none") return [event];
  const original = eventStart(event);
  const duration = eventEnd(event).getTime() - original.getTime();
  const cursor = new Date(original);
  if (cursor < rangeStart) {
    const dayDifference = Math.floor((rangeStart.getTime() - cursor.getTime()) / 86400000);
    if (event.repeat === "daily") cursor.setDate(cursor.getDate() + dayDifference);
    if (event.repeat === "weekly") cursor.setDate(cursor.getDate() + Math.floor(dayDifference / 7) * 7);
    if (event.repeat === "monthly") cursor.setMonth(cursor.getMonth() + ((rangeStart.getFullYear() - cursor.getFullYear()) * 12 + rangeStart.getMonth() - cursor.getMonth()));
    while (cursor < rangeStart) {
      if (event.repeat === "daily") cursor.setDate(cursor.getDate() + 1);
      if (event.repeat === "weekly") cursor.setDate(cursor.getDate() + 7);
      if (event.repeat === "monthly") cursor.setMonth(cursor.getMonth() + 1);
    }
  }
  const rows: CalendarEvent[] = [];
  for (let count = 0; cursor < rangeEnd && count < 400; count += 1) {
    const start = cursor.toISOString();
    const occurrenceDay = dayKey(cursor);
    rows.push({ ...event, id: `${event.id}@${occurrenceDay}`, seriesId: event.id, start, end: new Date(cursor.getTime() + duration).toISOString() });
    if (event.repeat === "daily") cursor.setDate(cursor.getDate() + 1);
    if (event.repeat === "weekly") cursor.setDate(cursor.getDate() + 7);
    if (event.repeat === "monthly") cursor.setMonth(cursor.getMonth() + 1);
  }
  return rows;
}
function getUser(): { id: number | null; name: string } { try { const user = JSON.parse(localStorage.getItem("ndertoks_user") ?? "{}") as { id?: number; name?: string }; return { id: typeof user.id === "number" ? user.id : null, name: user.name ?? "" }; } catch { return { id: null, name: "" }; } }
function emptyEvent(date: string, project?: ProjectResponse): CalendarEvent { const start = localDateTime(date, "09:00"); return { id: "", title: "", type: "MEETING", projectId: project?.id ?? null, projectName: project?.name ?? "", start, end: localDateTime(date, "10:00"), allDay: false, location: "", participantIds: [], participantNames: [], description: "", reminder: "15m", repeat: "none" }; }
function shiftEvent(event: CalendarEvent, day: string): CalendarEvent { const oldStart = eventStart(event); const oldEnd = eventEnd(event); const duration = oldEnd.getTime() - oldStart.getTime(); const start = localDateTime(day, event.allDay ? "00:00" : timeLabel(event.start)); return { ...event, start, end: new Date(new Date(start).getTime() + Math.max(duration, event.allDay ? 86400000 : 0)).toISOString() }; }

export function CalendarPage() {
  const { t, i18n } = useTranslation("calendar");
  const locale = i18n.resolvedLanguage === "sq" ? "sq-AL" : "en-GB";
  const [searchParams] = useSearchParams();
  const initialProjectId = searchParams.get("projectId");
  const [view, setView] = useState<CalendarView>(() => window.matchMedia("(max-width: 760px)").matches ? "agenda" : "month");
  const [anchor, setAnchor] = useState(() => new Date());
  const [selectedDay, setSelectedDay] = useState(() => dayKey(new Date()));
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [members, setMembers] = useState<MemberResponse[]>([]);
  const [apiEvents, setApiEvents] = useState<CalendarEvent[]>([]);
  const [customEvents, setCustomEvents] = useState<CalendarEvent[]>([]);
  const [filters, setFilters] = useState<CalendarFilters>(() => initialFilters(initialProjectId));
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [hydrated, setHydrated] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [draft, setDraft] = useState<CalendarEvent | null>(null);
  const [formError, setFormError] = useState("");
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [conflictNotice, setConflictNotice] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const today = dayKey(new Date());
  const monthStart = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  const gridStart = startOfWeek(monthStart);
  const monthDays = Array.from({ length: 42 }, (_, index) => { const date = new Date(gridStart); date.setDate(gridStart.getDate() + index); return date; });
  const weekStart = startOfWeek(anchor);
  const weekDays = Array.from({ length: 7 }, (_, index) => { const date = new Date(weekStart); date.setDate(weekStart.getDate() + index); return date; });
  const user = getUser();
  const storageKey = `${STORAGE_KEY}:${user.id ?? "anon"}`;
  const allEvents = useMemo(() => [...new Map([...apiEvents, ...customEvents].map((event) => [event.id, event])).values()], [apiEvents, customEvents]);

  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(storageKey) ?? "[]") as CalendarEvent[];
      if (Array.isArray(stored)) setCustomEvents(stored);
    } catch { localStorage.removeItem(storageKey); }
    setHydrated(true);
  }, []);

  useEffect(() => { if (hydrated) localStorage.setItem(storageKey, JSON.stringify(customEvents)); }, [customEvents, hydrated, storageKey]);

  useEffect(() => { setFilters((current) => ({ ...current, projectId: initialProjectId ?? "" })); }, [initialProjectId]);

  useEffect(() => {
    if (!draft && !selectedEvent) return;
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") { setDraft(null); setSelectedEvent(null); } };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [draft, selectedEvent]);

  useEffect(() => {
    let cancelled = false;
    async function loadCalendarData() {
      setLoading(true);
      setLoadError(false);
      try {
        const projectRows = await apiClient.get<ProjectResponse[]>("/projects");
        if (cancelled) return;
        setProjects(projectRows);
        let incompleteSources = false;
        const projectData = await Promise.all(projectRows.map(async (project) => {
          const [overview, projectMembers, expenses] = await Promise.all([
            apiClient.get<PhaseResponse>(`/phases?projectId=${project.id}`).catch(() => null),
            apiClient.get<MemberResponse[]>(`/projects/${project.id}/members`).catch(() => null),
            apiClient.get<ExpenseResponse[]>(`/budget/projects/${project.id}/expenses`).catch(() => []),
          ]);
          if (!overview || !projectMembers) incompleteSources = true;
          const taskGroups = await Promise.all((overview?.phases ?? []).map(({ phase }) => apiClient.get<TaskResponse[]>(`/tasks?phaseId=${phase.id}`).catch(() => { incompleteSources = true; return []; })));
          const phaseEvents: CalendarEvent[] = (overview?.phases ?? []).map(({ phase }) => ({ id: `phase-${phase.id}`, title: t(phase.status === "AWAITING_APPROVAL" ? "phaseEvent.approvalTitle" : "phaseEvent.phaseTitle", { name: phase.name }), type: "PHASE", projectId: project.id, projectName: project.name, start: localDateTime(phase.plannedEnd, "09:00"), end: localDateTime(phase.plannedEnd, "10:00"), allDay: false, location: "", participantIds: [], participantNames: [], description: t("phaseEvent.description", { name: phase.name }), reminder: "1d", repeat: "none", phaseId: phase.id }));
          const tasks = taskGroups.flat().map((task) => {
            const assignee = projectMembers?.find((member) => member.userId === task.assigneeId);
            return { id: `task-${task.id}`, title: task.title, type: "TASK" as const, projectId: project.id, projectName: project.name, start: localDateTime(task.deadline, "09:00"), end: localDateTime(task.deadline, "10:00"), allDay: false, location: "", participantIds: assignee ? [assignee.userId] : [], participantNames: assignee ? [assignee.name] : [], description: task.description, reminder: "1d" as const, repeat: "none" as const, taskId: task.id, phaseId: task.phaseId, completed: task.status === "DONE" };
          });
          const paymentEvents: CalendarEvent[] = expenses.map((expense) => ({ id: `expense-${expense.id}`, title: expense.description || expense.category, type: "PAYMENT", projectId: project.id, projectName: project.name, start: localDateTime(expense.date, "09:00"), end: localDateTime(expense.date, "09:30"), allDay: false, location: "", participantIds: [], participantNames: [], description: `${expense.category} · ${t(`expenseStatus.${expense.status}`)}`, reminder: "none", repeat: "none", phaseId: expense.phaseId, expenseId: expense.id }));
          return { projectMembers, events: [...phaseEvents, ...tasks, ...paymentEvents] };
        }));
        if (cancelled) return;
        setMembers(projectData.flatMap((row) => row.projectMembers ?? []));
        setApiEvents(projectData.flatMap((row) => row.events));
        setLoadError(incompleteSources);
      } catch {
        if (!cancelled) setLoadError(true);
      } finally { if (!cancelled) setLoading(false); }
    }
    void loadCalendarData();
    return () => { cancelled = true; };
  }, [initialProjectId, loadAttempt, t]);

  const filteredEvents = useMemo(() => {
    const query = normalize(filters.search.trim());
    const userName = normalize(user.name);
    const base = allEvents.filter((event) => {
      if (!filters.types[event.type]) return false;
      if (filters.projectId && String(event.projectId) !== filters.projectId) return false;
      if (filters.memberId && !event.participantIds.includes(Number(filters.memberId))) return false;
      if (filters.onlyMine && !(user.id !== null && event.participantIds.includes(user.id)) && !(userName && event.participantNames.some((name) => normalize(name) === userName))) return false;
      return !query || normalize(event.title).includes(query);
    });
    const rangeStart = view === "month" ? gridStart : view === "week" ? weekStart : dateFromKey(selectedDay);
    const rangeEnd = new Date(rangeStart);
    rangeEnd.setDate(rangeEnd.getDate() + (view === "month" ? 42 : view === "week" ? 7 : view === "agenda" ? 60 : 1));
    return base.flatMap((event) => expandRecurring(event, rangeStart, rangeEnd)).sort((a, b) => a.start.localeCompare(b.start));
  }, [allEvents, filters, gridStart, selectedDay, user.id, user.name, view, weekStart]);

  const visibleEvents = useMemo(() => filteredEvents.filter((event) => {
    const date = dateFromKey(dateInput(event.start));
    if (view === "day") return dateInput(event.start) === selectedDay;
    if (view === "week") { const end = new Date(weekStart); end.setDate(end.getDate() + 7); return date >= weekStart && date < end; }
    if (view === "agenda") { const from = dateFromKey(selectedDay); const until = new Date(from); until.setDate(until.getDate() + 60); return date >= from && date < until; }
    return date.getFullYear() === anchor.getFullYear() && date.getMonth() === anchor.getMonth();
  }), [anchor, filteredEvents, selectedDay, view, weekStart]);

  const conflictedIds = useMemo(() => {
    const conflicts = new Set<string>();
    for (let leftIndex = 0; leftIndex < filteredEvents.length; leftIndex += 1) {
      for (let rightIndex = leftIndex + 1; rightIndex < filteredEvents.length; rightIndex += 1) {
        const left = filteredEvents[leftIndex]; const right = filteredEvents[rightIndex];
        const sharedPeople = left.participantIds.some((id) => right.participantIds.includes(id)) || left.participantNames.some((name) => right.participantNames.includes(name));
        if (sharedPeople && overlaps(left, right)) { conflicts.add(left.id); conflicts.add(right.id); }
      }
    }
    return conflicts;
  }, [filteredEvents]);

  const weekEvents = filteredEvents.filter((event) => { const date = dateFromKey(dateInput(event.start)); const end = new Date(weekStart); end.setDate(end.getDate() + 7); return date >= weekStart && date < end; }).slice(0, 5);
  const activeFilterCount = Number(Boolean(filters.search || filters.projectId || filters.memberId || filters.onlyMine)) + Object.values(filters.types).filter((enabled) => !enabled).length;

  function updateFilter<K extends keyof CalendarFilters>(key: K, value: CalendarFilters[K]) { setFilters((current) => ({ ...current, [key]: value })); }
  function changeView(next: CalendarView) { setView(next); if (next === "agenda" && window.matchMedia("(max-width: 760px)").matches) setSelectedDay(today); }
  function movePeriod(direction: number) { const next = new Date(anchor); if (view === "day") next.setDate(next.getDate() + direction); else if (view === "week") next.setDate(next.getDate() + 7 * direction); else next.setMonth(next.getMonth() + direction); setAnchor(next); setSelectedDay(dayKey(next)); }
  function chooseDay(date: Date) { setAnchor(date); setSelectedDay(dayKey(date)); }
  function eventIsLate(event: CalendarEvent) { return event.type === "TASK" && !event.completed && dateInput(event.start) < today; }
  function eventClass(event: CalendarEvent) { return `type-${event.type.toLowerCase()}${eventIsLate(event) ? " late" : ""}${conflictedIds.has(event.id) ? " conflicted" : ""}`; }
  function openCreate(date = selectedDay) { const project = projects.find((row) => row.id === Number(filters.projectId)); setDraft(emptyEvent(date, project)); setFormError(""); }
  function openEdit(event: CalendarEvent) { const source = customEvents.find((row) => row.id === (event.seriesId ?? event.id)) ?? event; setDraft({ ...source, id: source.seriesId ?? source.id }); setFormError(""); setSelectedEvent(null); }
  function selectProject(value: string) { const project = projects.find((row) => row.id === Number(value)); setDraft((current) => current ? { ...current, projectId: project?.id ?? null, projectName: project?.name ?? "", participantIds: [], participantNames: [] } : current); }
  function toggleParticipant(member: MemberResponse) { setDraft((current) => { if (!current) return current; const selected = current.participantIds.includes(member.userId); return { ...current, participantIds: selected ? current.participantIds.filter((id) => id !== member.userId) : [...current.participantIds, member.userId], participantNames: selected ? current.participantNames.filter((name) => name !== member.name) : [...current.participantNames, member.name] }; }); }

  function saveEvent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (projects.length > 0 && !draft?.projectId) { setFormError(t("event.projectRequired")); return; }
    if (!draft?.title.trim() || !draft.start || !draft.end || new Date(draft.end) < new Date(draft.start)) { setFormError(t("event.required")); return; }
    const saved = { ...draft, id: draft.id || `event-${globalThis.crypto?.randomUUID?.() ?? Date.now()}` };
    setCustomEvents((current) => current.some((row) => row.id === saved.id) ? current.map((row) => row.id === saved.id ? saved : row) : [...current, saved]);
    setDraft(null);
  }

  function deleteEvent(event: CalendarEvent) {
    if (!window.confirm(t("event.confirmDelete"))) return;
    const id = event.seriesId ?? event.id;
    setCustomEvents((current) => current.filter((row) => row.id !== id));
    setSelectedEvent(null);
    setDraft(null);
  }

  function dropEvent(day: string) {
    if (!draggedId) return;
    const event = customEvents.find((row) => row.id === draggedId);
    if (event) setCustomEvents((current) => current.map((row) => row.id === draggedId ? shiftEvent(row, day) : row));
    setDraggedId(null);
  }

  function eventButton(event: CalendarEvent, compact = false) {
    const late = eventIsLate(event);
    return <button className={`calendar-event-chip ${eventClass(event)}${compact ? " compact" : ""}`} type="button" key={event.id} draggable={Boolean(customEvents.find((row) => row.id === event.id))} onDragStart={() => setDraggedId(event.id)} onClick={(click) => { click.stopPropagation(); setSelectedEvent(event); }} title={`${event.title} · ${event.projectName}`}><b>{eventTypes.find((type) => type.id === event.type)?.icon}</b>{compact ? (event.allDay ? t("allDay") : timeLabel(event.start)) : event.title}{late && <span className="calendar-late-tag">{t("late")}</span>}</button>;
  }

  const draftMembers = draft?.projectId ? members.filter((member) => member.projectId === draft.projectId && member.status === "ACTIVE") : [];
  const monthValue = `${anchor.getFullYear()}-${String(anchor.getMonth() + 1).padStart(2, "0")}`;
  const miniDays = monthDays;

  return (
    <section className="calendar-page">
      <header className="calendar-heading"><div><div className="eyebrow">{t("eyebrow")}</div><h1>{t("title")}</h1><p>{t("subtitle")}</p><div className="calendar-project-context"><span>{t("projectContext")}</span><strong>{projects.find((project) => project.id === Number(filters.projectId))?.name ?? t("allProjects")}</strong></div></div><button className="button button-primary" type="button" onClick={() => openCreate()}>＋ {t("newEvent")}</button></header>
      {loading && <div className="calendar-skeleton" role="status" aria-label={t("loading")}><i /><i /><i /></div>}
      {loadError && <p className="calendar-load-error" role="status">{t("loadError")} <button type="button" onClick={() => setLoadAttempt((attempt) => attempt + 1)}>{t("retry")}</button></p>}
      {conflictNotice && <div className="calendar-conflict-notice"><b>⚠ {t("conflict")}</b><span>{t("conflictHint")}</span><button type="button" onClick={() => setConflictNotice(false)} aria-label={t("detail.close")}>×</button></div>}
      <div className="calendar-layout">
        <aside className="calendar-sidebar">
          <div className="calendar-mini-head"><strong>{monthLabel(anchor, locale)}</strong><span><button type="button" aria-label={t("back")} onClick={() => setAnchor(new Date(anchor.getFullYear(), anchor.getMonth() - 1, 1))}>‹</button><button type="button" aria-label={t("forward")} onClick={() => setAnchor(new Date(anchor.getFullYear(), anchor.getMonth() + 1, 1))}>›</button></span></div>
          <div className="calendar-mini-grid">{weekdayIndices.map((index) => <b key={index}>{t(`weekdays.${index}`)}</b>)}{miniDays.map((date, index) => <button className={`${date.getMonth() === anchor.getMonth() ? "" : "outside"} ${dayKey(date) === today ? "today" : ""} ${dayKey(date) === selectedDay ? "selected" : ""}`} key={`${dayKey(date)}-${index}`} type="button" onClick={() => chooseDay(date)}>{date.getDate()}</button>)}</div>
          <div className="calendar-side-section"><h2>{t("thisWeek")}</h2>{weekEvents.length ? weekEvents.map((event) => <button className="calendar-week-item" key={event.id} type="button" onClick={() => { chooseDay(dateFromKey(event.start)); setSelectedEvent(event); }}><i className={`calendar-dot ${eventClass(event)}`} /><span><b>{event.title}</b><small>{dateLabel(dateFromKey(event.start))} · {event.allDay ? t("allDay") : timeLabel(event.start)}</small></span></button>) : <p className="calendar-muted">{t("noWeekEvents")}</p>}</div>
          <div className="calendar-side-section calendar-filters"><h2>{t("layers")}</h2><div className="calendar-layer-list">{eventTypes.map((type) => <label className={`calendar-layer type-${type.id.toLowerCase()}`} key={type.id}><input type="checkbox" checked={filters.types[type.id]} onChange={(change) => updateFilter("types", { ...filters.types, [type.id]: change.target.checked })} /><i aria-hidden="true">{type.icon}</i><span>{t(`eventTypes.${type.id}`)}</span></label>)}</div></div>
        </aside>
        <div className="calendar-main">
          <div className="calendar-mobile-filter-row"><button type="button" aria-expanded={mobileFiltersOpen} onClick={() => setMobileFiltersOpen((open) => !open)}><span>☷ {t("filters")}</span>{activeFilterCount > 0 && <b>{activeFilterCount}</b>}<span>{mobileFiltersOpen ? "−" : "+"}</span></button></div>
          {mobileFiltersOpen && <div className="calendar-mobile-filter-panel"><input type="search" aria-label={t("search")} placeholder={t("search")} value={filters.search} onChange={(change) => updateFilter("search", change.target.value)} /><select aria-label={t("project")} value={filters.projectId} onChange={(change) => updateFilter("projectId", change.target.value)}><option value="">{t("allProjects")}</option>{projects.map((project) => <option value={project.id} key={project.id}>{project.name}</option>)}</select><select aria-label={t("member")} value={filters.memberId} onChange={(change) => updateFilter("memberId", change.target.value)}><option value="">{t("allMembers")}</option>{members.map((member) => <option value={member.userId} key={`${member.projectId}-${member.userId}`}>{member.name}</option>)}</select><label className="calendar-mobile-only-mine"><input type="checkbox" checked={filters.onlyMine} onChange={(change) => updateFilter("onlyMine", change.target.checked)} />{t("onlyMine")}</label><div className="calendar-mobile-layer-grid" aria-label={t("layers")}>{eventTypes.map((type) => <label className={`calendar-layer type-${type.id.toLowerCase()}`} key={type.id}><input type="checkbox" checked={filters.types[type.id]} onChange={(change) => updateFilter("types", { ...filters.types, [type.id]: change.target.checked })} /><i aria-hidden="true">{type.icon}</i><span>{t(`eventTypes.${type.id}`)}</span></label>)}</div></div>}
          <div className="calendar-toolbar"><div className="calendar-period"><button type="button" onClick={() => chooseDay(new Date())}>{t("today")}</button><button type="button" aria-label={t("back")} onClick={() => movePeriod(-1)}>‹</button><button type="button" aria-label={t("forward")} onClick={() => movePeriod(1)}>›</button><h2>{view === "day" ? dateLabel(dateFromKey(selectedDay)) : monthLabel(anchor, locale)}</h2><input className="calendar-period-picker" type="month" aria-label={t("chooseMonth")} value={monthValue} onChange={(change) => { const date = new Date(`${change.target.value}-01T00:00:00`); setAnchor(date); setSelectedDay(dayKey(date)); }} />{view === "day" && <input className="calendar-day-picker" type="date" aria-label={t("chooseDate")} value={selectedDay} onChange={(change) => chooseDay(dateFromKey(change.target.value))} />}</div><div className="calendar-toolbar-bottom"><div className="calendar-view-switch">{(["month", "week", "day", "agenda"] as CalendarView[]).map((item) => <button type="button" className={view === item ? "active" : ""} key={item} onClick={() => changeView(item)}>{t(`views.${item}`)}</button>)}</div><div className="calendar-filters-inline"><input type="search" aria-label={t("search")} placeholder={t("search")} value={filters.search} onChange={(change) => updateFilter("search", change.target.value)} /><select aria-label={t("project")} value={filters.projectId} onChange={(change) => updateFilter("projectId", change.target.value)}><option value="">{t("allProjects")}</option>{projects.map((project) => <option value={project.id} key={project.id}>{project.name}</option>)}</select><select aria-label={t("member")} value={filters.memberId} onChange={(change) => updateFilter("memberId", change.target.value)}><option value="">{t("allMembers")}</option>{members.map((member) => <option value={member.userId} key={`${member.projectId}-${member.userId}`}>{member.name}</option>)}</select><label><input type="checkbox" checked={filters.onlyMine} onChange={(change) => updateFilter("onlyMine", change.target.checked)} />{t("onlyMine")}</label><details className="calendar-mobile-layers"><summary>{t("layers")}</summary><div>{eventTypes.map((type) => <label className={`calendar-layer type-${type.id.toLowerCase()}`} key={type.id}><input type="checkbox" checked={filters.types[type.id]} onChange={(change) => updateFilter("types", { ...filters.types, [type.id]: change.target.checked })} /><i aria-hidden="true">{type.icon}</i><span>{t(`eventTypes.${type.id}`)}</span></label>)}</div></details></div></div></div>
          {view === "month" && <div className="calendar-month"><div className="calendar-weekdays">{weekdayIndices.map((index) => <span key={index}>{t(`weekdays.${index}`)}</span>)}</div><div className="calendar-month-grid">{monthDays.map((date, index) => { const rows = filteredEvents.filter((event) => sameDay(event.start, dayKey(date))); return <div className={`calendar-day-cell ${date.getMonth() !== anchor.getMonth() ? "outside" : ""} ${dayKey(date) === today ? "today" : ""} ${dayKey(date) === selectedDay ? "selected" : ""}`} key={`${dayKey(date)}-${index}`} onDragOver={(over) => { if (draggedId) over.preventDefault(); }} onDrop={() => dropEvent(dayKey(date))}><button className="calendar-date-number" type="button" onClick={() => chooseDay(date)}>{date.getDate()}</button><span className="calendar-cell-events">{rows.slice(0, 3).map((event) => eventButton(event))}{rows.length > 3 && <small>{t("moreEvents", { n: rows.length - 3 })}</small>}</span></div>; })}</div></div>}
          {view === "week" && <div className="calendar-week-view">{weekDays.map((date) => { const rows = filteredEvents.filter((event) => sameDay(event.start, dayKey(date))); return <div className={`calendar-week-column ${dayKey(date) === today ? "today" : ""}`} key={dayKey(date)} onDragOver={(over) => { if (draggedId) over.preventDefault(); }} onDrop={() => dropEvent(dayKey(date))}><button className="calendar-week-date" type="button" onClick={() => { chooseDay(date); setView("day"); }}><span>{t(`weekdays.${(date.getDay() + 6) % 7}`)}</span><b>{date.getDate()}</b></button>{rows.map((event) => eventButton(event))}</div>; })}</div>}
          {(view === "agenda" || view === "day") && <div className="calendar-agenda">{visibleEvents.length ? visibleEvents.map((event) => <article className={`calendar-agenda-row ${eventIsLate(event) ? "late" : ""}`} key={event.id}><time>{event.allDay ? t("allDay") : timeLabel(event.start)}{view === "agenda" && <small>{dateLabel(dateFromKey(event.start))}</small>}</time><i className={`calendar-dot ${eventClass(event)}`} /><div><button type="button" className="calendar-event-title" onClick={() => setSelectedEvent(event)}>{event.title}</button><p>{event.projectName}{event.location ? ` · ${event.location}` : ""}</p></div><span className={`calendar-type-pill ${eventClass(event)}`}>{t(`eventTypes.${event.type}`)}</span></article>) : <div className="calendar-empty"><span>▦</span><strong>{t("noEvents")}</strong><p>{t("noEventsHint")}</p><button className="button button-primary" type="button" onClick={() => openCreate()}>{t("newEvent")}</button></div>}</div>}
        </div>
      </div>

      {draft && <div className="calendar-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setDraft(null); }}><section className="calendar-modal" role="dialog" aria-modal="true" aria-labelledby="calendar-modal-title"><div className="calendar-modal-heading"><h2 id="calendar-modal-title">{draft.id ? t("event.editTitle") : t("event.createTitle")}</h2><button type="button" onClick={() => setDraft(null)} aria-label={t("detail.close")}>×</button></div><form onSubmit={saveEvent}><label className="calendar-form-field full"><span>{t("event.title")}</span><input autoFocus maxLength={140} required value={draft.title} onChange={(change) => setDraft({ ...draft, title: change.target.value })} /></label><div className="calendar-form-grid"><label className="calendar-form-field"><span>{t("event.type")}</span><select value={draft.type} onChange={(change) => setDraft({ ...draft, type: change.target.value as CalendarEventType })}>{eventTypes.map((type) => <option key={type.id} value={type.id}>{t(`eventTypes.${type.id}`)}</option>)}</select></label><label className="calendar-form-field"><span>{t("event.project")}</span><select value={draft.projectId ?? ""} onChange={(change) => selectProject(change.target.value)}><option value="">—</option>{projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}</select></label><label className="calendar-form-field"><span>{t("event.startDate")}</span><input type="date" required value={dateInput(draft.start)} onChange={(change) => setDraft({ ...draft, start: localDateTime(change.target.value, timeLabel(draft.start)) })} /></label><label className="calendar-form-field"><span>{t("event.endDate")}</span><input type="date" required value={dateInput(draft.end)} onChange={(change) => setDraft({ ...draft, end: localDateTime(change.target.value, timeLabel(draft.end)) })} /></label><label className="calendar-form-field"><span>{t("event.startTime")}</span><input type="time" disabled={draft.allDay} value={timeLabel(draft.start)} onChange={(change) => setDraft({ ...draft, start: localDateTime(dateInput(draft.start), change.target.value) })} /></label><label className="calendar-form-field"><span>{t("event.endTime")}</span><input type="time" disabled={draft.allDay} value={timeLabel(draft.end)} onChange={(change) => setDraft({ ...draft, end: localDateTime(dateInput(draft.end), change.target.value) })} /></label><label className="calendar-form-field"><span>{t("event.location")}</span><input maxLength={120} value={draft.location} onChange={(change) => setDraft({ ...draft, location: change.target.value })} /></label><label className="calendar-form-field"><span>{t("event.reminder")}</span><select value={draft.reminder} onChange={(change) => setDraft({ ...draft, reminder: change.target.value as CalendarEvent["reminder"] })}><option value="none">{t("event.noReminder")}</option><option value="15m">{t("event.remind15")}</option><option value="1h">{t("event.remind1h")}</option><option value="1d">{t("event.remind1d")}</option></select></label><label className="calendar-form-field"><span>{t("event.repeat")}</span><select value={draft.repeat} onChange={(change) => setDraft({ ...draft, repeat: change.target.value as CalendarEvent["repeat"] })}><option value="none">{t("event.noRepeat")}</option><option value="daily">{t("event.daily")}</option><option value="weekly">{t("event.weekly")}</option><option value="monthly">{t("event.monthly")}</option></select></label><label className="calendar-all-day"><input type="checkbox" checked={draft.allDay} onChange={(change) => { const date = dateInput(draft.start); const end = dateInput(draft.end); if (change.target.checked) { const dayAfter = dateFromKey(end); dayAfter.setDate(dayAfter.getDate() + 1); setDraft({ ...draft, allDay: true, start: localDateTime(date, "00:00"), end: localDateTime(dayKey(dayAfter), "00:00") }); } else setDraft({ ...draft, allDay: false, start: localDateTime(date, "09:00"), end: localDateTime(end, "10:00") }); }} />{t("allDay")}</label><div className="calendar-form-field full"><span>{t("event.participants")}</span>{draftMembers.length ? <div className="calendar-participant-list">{draftMembers.map((member) => <label key={`${member.projectId}-${member.userId}`}><input type="checkbox" checked={draft.participantIds.includes(member.userId)} onChange={() => toggleParticipant(member)} />{member.name}</label>)}</div> : <small className="calendar-muted">{t("event.noMembers")}</small>}</div><label className="calendar-form-field full"><span>{t("event.description")}</span><textarea rows={3} maxLength={1000} value={draft.description} onChange={(change) => setDraft({ ...draft, description: change.target.value })} /></label></div>{formError && <p className="calendar-form-error" role="alert">{formError}</p>}<div className="calendar-modal-actions">{customEvents.some((event) => event.id === draft.id) && <button className="calendar-delete-button" type="button" onClick={() => deleteEvent(draft)}>{t("event.delete")}</button>}<button className="button button-secondary" type="button" onClick={() => setDraft(null)}>{t("event.cancel")}</button><button className="button button-primary" type="submit">{t("event.save")}</button></div></form></section></div>}

      {selectedEvent && <div className="calendar-drawer-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedEvent(null); }}><aside className="calendar-drawer" role="dialog" aria-modal="true" aria-labelledby="calendar-drawer-title"><div className="calendar-drawer-heading"><span className={`calendar-dot ${eventClass(selectedEvent)}`} /><button type="button" onClick={() => setSelectedEvent(null)} aria-label={t("detail.close")}>×</button></div><span className={`calendar-type-pill ${eventClass(selectedEvent)}`}>{t(`eventTypes.${selectedEvent.type}`)}</span><h2 id="calendar-drawer-title">{selectedEvent.title}</h2>{eventIsLate(selectedEvent) && <p className="calendar-late-notice">{t("late")}</p>}{conflictedIds.has(selectedEvent.id) && <p className="calendar-late-notice">{t("conflict")}</p>}<div className="calendar-detail-line"><b>{dateLabel(dateFromKey(selectedEvent.start))}</b><span>{selectedEvent.allDay ? t("allDay") : `${timeLabel(selectedEvent.start)}–${timeLabel(selectedEvent.end)}`}</span></div><div className="calendar-detail-section"><small>{t("detail.project")}</small><p>{selectedEvent.projectName || "—"}</p>{selectedEvent.projectId && <Link to={`/projects/${selectedEvent.projectId}`}>{t("detail.openProject")} →</Link>}</div>{selectedEvent.location && <div className="calendar-detail-section"><small>{t("detail.location")}</small><p>{selectedEvent.location}</p></div>}{selectedEvent.participantNames.length > 0 && <div className="calendar-detail-section"><small>{t("detail.participants")}</small><p>{selectedEvent.participantNames.join(", ")}</p></div>}{selectedEvent.description && <div className="calendar-detail-section"><small>{t("detail.description")}</small><p>{selectedEvent.description}</p></div>}{selectedEvent.taskId && <Link className="calendar-detail-link" to={`/tasks?phaseId=${selectedEvent.phaseId}&projectId=${selectedEvent.projectId}`}>{t("detail.openTask")} →</Link>}{selectedEvent.phaseId && !selectedEvent.taskId && <Link className="calendar-detail-link" to={`/phases?projectId=${selectedEvent.projectId}`}>{t("detail.openPhase")} →</Link>}{selectedEvent.expenseId && <Link className="calendar-detail-link" to={`/budget?projectId=${selectedEvent.projectId}`}>{t("detail.openBudget")} →</Link>}<div className="calendar-drawer-actions">{customEvents.some((event) => event.id === (selectedEvent.seriesId ?? selectedEvent.id)) && <button className="calendar-delete-button" type="button" onClick={() => deleteEvent(selectedEvent)}>{t("event.delete")}</button>}{customEvents.some((event) => event.id === (selectedEvent.seriesId ?? selectedEvent.id)) && <button className="button button-primary" type="button" onClick={() => openEdit(selectedEvent)}>{t("event.editTitle")}</button>}</div></aside></div>}
      {conflictedIds.size > 0 && <button className="calendar-conflict-floating" type="button" onClick={() => setConflictNotice((open) => !open)} title={t("conflict")}>⚠ {conflictedIds.size}</button>}
    </section>
  );
}
