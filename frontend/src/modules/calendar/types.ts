export type CalendarEventType = "TASK" | "PHASE" | "PAYMENT" | "INSPECTION" | "MEETING" | "DELIVERY" | "ABSENCE";
export type CalendarView = "month" | "week" | "day" | "agenda";

export interface CalendarEvent {
  id: string;
  title: string;
  type: CalendarEventType;
  projectId: number | null;
  projectName: string;
  start: string;
  end: string;
  allDay: boolean;
  location: string;
  participantIds: number[];
  participantNames: string[];
  description: string;
  reminder: "none" | "15m" | "1h" | "1d";
  repeat: "none" | "daily" | "weekly" | "monthly";
  taskId?: number;
  phaseId?: number;
  expenseId?: number;
  completed?: boolean;
  seriesId?: string;
}

export interface CalendarProject { id: number; name: string }
export interface CalendarMember { id: number; userId: number; name: string; status: string }
