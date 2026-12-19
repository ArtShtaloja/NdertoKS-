import type { CalendarEventType } from "./types";

export const eventTypes: Array<{ id: CalendarEventType; icon: string }> = [
  { id: "TASK", icon: "✓" },
  { id: "PHASE", icon: "◷" },
  { id: "PAYMENT", icon: "€" },
  { id: "INSPECTION", icon: "⌕" },
  { id: "MEETING", icon: "♧" },
  { id: "DELIVERY", icon: "▣" },
  { id: "ABSENCE", icon: "☼" },
];
