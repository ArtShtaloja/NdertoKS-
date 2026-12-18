import type { CalendarEvent, CalendarEventType } from "./types";

function dateAt(offset: number, hour = 9, minute = 0): string {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
}

export const eventTypes: Array<{ id: CalendarEventType; label: string; icon: string }> = [
  { id: "TASK", label: "Afat detyre", icon: "✓" },
  { id: "PHASE", label: "Fazë / aprovim", icon: "◷" },
  { id: "PAYMENT", label: "Pagesë", icon: "€" },
  { id: "INSPECTION", label: "Inspektim / leje", icon: "⌕" },
  { id: "MEETING", label: "Takim", icon: "♧" },
  { id: "DELIVERY", label: "Dorëzim materiali", icon: "▣" },
  { id: "ABSENCE", label: "Mungesë", icon: "☼" },
];

export const demoEvents: CalendarEvent[] = [
  { id: "demo-1", title: "Inspektim në Komunën e Prishtinës", type: "INSPECTION", projectId: null, projectName: "Kompleksi Arbëria", start: dateAt(1, 10), end: dateAt(1, 11), allDay: false, location: "Komuna e Prishtinës", participantIds: [], participantNames: ["Arta Osmani"], description: "Kontrolli i dokumentacionit dhe lejes së ndërtimit.", reminder: "1d", repeat: "none" },
  { id: "demo-2", title: "Derdhja e pllakës – kati 3", type: "TASK", projectId: null, projectName: "Kompleksi Arbëria", start: dateAt(2, 8), end: dateAt(2, 15), allDay: false, location: "Kantieri, Prishtinë", participantIds: [], participantNames: ["Arta Osmani", "Ilir Krasniqi"], description: "Kontrollo armaturën para derdhjes së betonit.", reminder: "1h", repeat: "none" },
  { id: "demo-3", title: "Pagesa e situacionit nr. 4", type: "PAYMENT", projectId: null, projectName: "Kompleksi Arbëria", start: dateAt(4, 9), end: dateAt(4, 9, 30), allDay: false, location: "", participantIds: [], participantNames: ["Arta Osmani"], description: "Afati i pagesës për punët e përfunduara në katin e dytë.", reminder: "1d", repeat: "none" },
  { id: "demo-4", title: "Dorëzimi i hekurit nga furnitori", type: "DELIVERY", projectId: null, projectName: "Shtëpia në Veternik", start: dateAt(5, 7, 30), end: dateAt(5, 9), allDay: false, location: "Kantieri, Veternik", participantIds: [], participantNames: ["Ilir Krasniqi"], description: "Pranimi dhe kontrolli i sasisë së hekurit.", reminder: "15m", repeat: "none" },
  { id: "demo-5", title: "Takim me klientin", type: "MEETING", projectId: null, projectName: "Kompleksi Arbëria", start: dateAt(6, 14), end: dateAt(6, 15), allDay: false, location: "Zyra e projektit", participantIds: [], participantNames: ["Arta Osmani", "Blerim Gashi"], description: "Shqyrtimi i përparimit dhe zgjedhja e materialeve.", reminder: "15m", repeat: "none" },
  { id: "demo-6", title: "Aprovimi i fazës: instalimet", type: "PHASE", projectId: null, projectName: "Shtëpia në Veternik", start: dateAt(8), end: dateAt(8), allDay: true, location: "", participantIds: [], participantNames: ["Arta Osmani"], description: "Afati i paraparë për aprovim të fazës së instalimeve.", reminder: "1d", repeat: "none" },
  { id: "demo-7", title: "Pushim – Ilir Krasniqi", type: "ABSENCE", projectId: null, projectName: "Kompleksi Arbëria", start: dateAt(9), end: dateAt(10), allDay: true, location: "", participantIds: [], participantNames: ["Ilir Krasniqi"], description: "Mungesë e planifikuar e ekipit.", reminder: "none", repeat: "none" },
];
