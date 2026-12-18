import { useMemo, useState } from "react";
import { demoEvents, eventTypes } from "./demoEvents";
import type { CalendarEvent, CalendarView } from "./types";
import "./calendar.css";

const weekdays = ["Hën", "Mar", "Mër", "Enj", "Pre", "Sht", "Die"];
const viewNames: Record<CalendarView, string> = { month: "Muaj", week: "Javë", day: "Ditë", agenda: "Agjendë" };

function dayKey(date: Date): string { return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`; }
function dateFromKey(value: string): Date { const [year, month, day] = value.split("-").map(Number); return new Date(year, month - 1, day); }
function startOfWeek(date: Date): Date { const result = new Date(date.getFullYear(), date.getMonth(), date.getDate()); result.setDate(result.getDate() - ((result.getDay() + 6) % 7)); return result; }
function dateLabel(date: Date): string { return `${String(date.getDate()).padStart(2, "0")}.${String(date.getMonth() + 1).padStart(2, "0")}.${date.getFullYear()}`; }
function timeLabel(value: string): string { return new Intl.DateTimeFormat("sq-AL", { hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(value)); }
function eventDate(event: CalendarEvent): string { return dayKey(new Date(event.start)); }
function monthLabel(date: Date): string { return new Intl.DateTimeFormat("sq-AL", { month: "long", year: "numeric" }).format(date); }

export function CalendarPage() {
  const [view, setView] = useState<CalendarView>(() => window.matchMedia("(max-width: 760px)").matches ? "agenda" : "month");
  const [anchor, setAnchor] = useState(() => new Date());
  const [selectedDay, setSelectedDay] = useState(() => dayKey(new Date()));
  const [events] = useState<CalendarEvent[]>(demoEvents);
  const today = dayKey(new Date());
  const monthStart = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  const gridStart = startOfWeek(monthStart);
  const monthDays = Array.from({ length: 42 }, (_, index) => { const date = new Date(gridStart); date.setDate(gridStart.getDate() + index); return date; });
  const weekStart = startOfWeek(anchor);
  const weekDays = Array.from({ length: 7 }, (_, index) => { const date = new Date(weekStart); date.setDate(weekStart.getDate() + index); return date; });
  const thisWeek = events.filter((event) => { const day = dateFromKey(eventDate(event)); const end = new Date(weekStart); end.setDate(end.getDate() + 7); return day >= weekStart && day < end; });
  const visibleEvents = useMemo(() => events.filter((event) => {
    const date = dateFromKey(eventDate(event));
    if (view === "day") return eventDate(event) === selectedDay;
    if (view === "week") return date >= weekStart && date < new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + 7);
    if (view === "agenda") return date >= new Date(today);
    return date.getFullYear() === anchor.getFullYear() && date.getMonth() === anchor.getMonth();
  }).sort((a, b) => a.start.localeCompare(b.start)), [anchor, events, selectedDay, today, view, weekStart]);

  function movePeriod(direction: number) {
    const next = new Date(anchor);
    if (view === "day") next.setDate(next.getDate() + direction);
    else if (view === "week") next.setDate(next.getDate() + 7 * direction);
    else next.setMonth(next.getMonth() + direction);
    setAnchor(next);
    setSelectedDay(dayKey(next));
  }

  function chooseDay(date: Date) { setAnchor(date); setSelectedDay(dayKey(date)); }

  return (
    <section className="calendar-page">
      <header className="calendar-heading"><div><div className="eyebrow">PLANIFIKIMI I PUNËVE</div><h1>Kalendari</h1><p>Një pamje e qartë e afateve dhe ngjarjeve të projektit.</p></div><button className="button button-primary" type="button" onClick={() => window.alert("Krijimi i ngjarjes do të jetë i disponueshëm së shpejti.")}>＋ Ngjarje e re</button></header>
      <div className="calendar-layout">
        <aside className="calendar-sidebar">
          <div className="calendar-mini-head"><strong>{monthLabel(anchor)}</strong><span><button type="button" aria-label="Muaji i kaluar" onClick={() => setAnchor(new Date(anchor.getFullYear(), anchor.getMonth() - 1, 1))}>‹</button><button type="button" aria-label="Muaji tjetër" onClick={() => setAnchor(new Date(anchor.getFullYear(), anchor.getMonth() + 1, 1))}>›</button></span></div>
          <div className="calendar-mini-grid">{weekdays.map((day) => <b key={day}>{day}</b>)}{monthDays.map((date, index) => <button className={`${date.getMonth() === anchor.getMonth() ? "" : "outside"} ${dayKey(date) === today ? "today" : ""} ${dayKey(date) === selectedDay ? "selected" : ""}`} key={`${dayKey(date)}-${index}`} type="button" onClick={() => chooseDay(date)}>{date.getDate()}</button>)}</div>
          <div className="calendar-side-section"><h2>Këtë javë</h2>{thisWeek.length ? thisWeek.slice(0, 4).map((event) => <button className="calendar-week-item" key={event.id} type="button" onClick={() => { chooseDay(dateFromKey(eventDate(event))); setView("day"); }}><i className={`calendar-dot type-${event.type.toLowerCase()}`} /><span><b>{event.title}</b><small>{dateLabel(dateFromKey(eventDate(event)))} · {event.allDay ? "Gjithë ditën" : timeLabel(event.start)}</small></span></button>) : <p className="calendar-muted">Nuk ka ngjarje këtë javë.</p>}</div>
          <div className="calendar-side-section calendar-legend"><h2>Llojet e ngjarjeve</h2>{eventTypes.map((type) => <label key={type.id}><input type="checkbox" defaultChecked /><i className={`calendar-dot type-${type.id.toLowerCase()}`} /><span>{type.label}</span></label>)}</div>
        </aside>
        <div className="calendar-main">
          <div className="calendar-toolbar"><div className="calendar-period"><button type="button" onClick={() => setAnchor(new Date())}>Sot</button><button type="button" aria-label="Mbrapa" onClick={() => movePeriod(-1)}>‹</button><button type="button" aria-label="Përpara" onClick={() => movePeriod(1)}>›</button><h2>{view === "day" ? dateLabel(dateFromKey(selectedDay)) : monthLabel(anchor)}</h2></div><div className="calendar-view-switch">{(["month", "week", "day", "agenda"] as CalendarView[]).map((item) => <button type="button" className={view === item ? "active" : ""} key={item} onClick={() => setView(item)}>{viewNames[item]}</button>)}</div></div>
          {view === "month" && <div className="calendar-month"><div className="calendar-weekdays">{weekdays.map((day) => <span key={day}>{day}</span>)}</div><div className="calendar-month-grid">{monthDays.map((date, index) => { const rows = events.filter((event) => eventDate(event) === dayKey(date)); return <button className={`calendar-day-cell ${date.getMonth() !== anchor.getMonth() ? "outside" : ""} ${dayKey(date) === today ? "today" : ""} ${dayKey(date) === selectedDay ? "selected" : ""}`} type="button" key={`${dayKey(date)}-${index}`} onClick={() => chooseDay(date)}><span className="calendar-date-number">{date.getDate()}</span><span className="calendar-cell-events">{rows.slice(0, 2).map((event) => <i key={event.id} className={`calendar-event-chip type-${event.type.toLowerCase()}`}><b>{eventTypes.find((type) => type.id === event.type)?.icon}</b>{event.title}</i>)}{rows.length > 2 && <small>+{rows.length - 2} të tjera</small>}</span></button>; })}</div></div>}
          {view === "week" && <div className="calendar-week-view">{weekDays.map((date) => { const rows = events.filter((event) => eventDate(event) === dayKey(date)); return <button className={`calendar-week-column ${dayKey(date) === today ? "today" : ""}`} key={dayKey(date)} type="button" onClick={() => chooseDay(date)}><span>{weekdays[(date.getDay() + 6) % 7]}</span><b>{date.getDate()}</b>{rows.map((event) => <i key={event.id} className={`calendar-event-chip type-${event.type.toLowerCase()}`}>{event.allDay ? "Gjithë ditën" : timeLabel(event.start)} · {event.title}</i>)}</button>; })}</div>}
          {(view === "agenda" || view === "day") && <div className="calendar-agenda">{visibleEvents.length ? visibleEvents.map((event) => <article className="calendar-agenda-row" key={event.id}><time>{event.allDay ? "Gjithë ditën" : timeLabel(event.start)}{view === "agenda" && <small>{dateLabel(dateFromKey(eventDate(event)))}</small>}</time><i className={`calendar-dot type-${event.type.toLowerCase()}`} /><div><h3>{event.title}</h3><p>{event.projectName}{event.location ? ` · ${event.location}` : ""}</p></div><span className={`calendar-type-pill type-${event.type.toLowerCase()}`}>{eventTypes.find((type) => type.id === event.type)?.label}</span></article>) : <div className="calendar-empty"><span>▦</span><strong>Nuk ka ngjarje për këtë periudhë</strong><p>Ngjarjet e projektit do të shfaqen këtu.</p></div>}</div>}
          <p className="calendar-demo-note">Ngjarje shembull · të dhënat lidhen me projektet kur zgjidhet një projekt.</p>
        </div>
      </div>
    </section>
  );
}
