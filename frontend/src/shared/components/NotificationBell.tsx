import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { apiClient } from "../ApiClient";

type NotificationType = "BUDGET_THRESHOLD" | "EXPENSE_RECORDED" | "EXPENSE_DISPUTED" | "PROJECT_INVITATION"
  | "PROJECT_MEMBER_ADDED" | "PHASE_SUBMITTED" | "PHASE_APPROVED" | "CORRECTION_REQUESTED" | "TASK_ASSIGNED" | "TASK_COMPLETED";
interface NotificationItem {
  id: number;
  type: NotificationType;
  projectName: string;
  phaseName: string | null;
  percent: 80 | 100 | null;
  createdAt: string;
  readAt: string | null;
}
interface NotificationResponse { items: NotificationItem[]; unreadCount: number }

export function NotificationBell() {
  const { t } = useTranslation();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [open, setOpen] = useState(false);

  async function refresh() {
    try {
      const response = await apiClient.get<NotificationResponse>("/budget/notifications");
      setItems(response.items);
      setUnreadCount(response.unreadCount);
    } catch {
      // Keep the workspace usable when notifications are unavailable.
    }
  }

  useEffect(() => {
    void refresh();
    const interval = window.setInterval(() => void refresh(), 60000);
    return () => window.clearInterval(interval);
  }, []);

  async function markRead(item: NotificationItem) {
    if (item.readAt) return;
    try {
      await apiClient.post(`/budget/notifications/${item.id}/read`);
      setItems((current) => current.map((entry) => entry.id === item.id
        ? { ...entry, readAt: new Date().toISOString() }
        : entry));
      setUnreadCount((count) => Math.max(0, count - 1));
    } catch {
      // Keep it unread if the server could not save the change.
    }
  }

  function messageFor(item: NotificationItem): string {
    const keys: Record<NotificationType, string> = {
      BUDGET_THRESHOLD: "notifications.budgetThreshold", EXPENSE_RECORDED: "notifications.expenseRecorded",
      EXPENSE_DISPUTED: "notifications.expenseDisputed", PROJECT_INVITATION: "notifications.projectInvitation",
      PROJECT_MEMBER_ADDED: "notifications.projectMemberAdded", PHASE_SUBMITTED: "notifications.phaseSubmitted",
      PHASE_APPROVED: "notifications.phaseApproved", CORRECTION_REQUESTED: "notifications.correctionRequested",
      TASK_ASSIGNED: "notifications.taskAssigned", TASK_COMPLETED: "notifications.taskCompleted",
    };
    const key = keys[item.type];
    return t(key, { ns: "budget", percent: item.percent ?? 0, phase: item.phaseName ?? "", project: item.projectName });
  }

  const panelStyle = {
    position: "absolute" as const, top: "44px", right: 0, zIndex: 20,
    width: "min(340px, calc(100vw - 28px))", maxHeight: "min(480px, calc(100vh - 90px))",
    overflowY: "auto" as const, padding: "12px", background: "white",
    border: "1px solid var(--line)", borderRadius: "12px", boxShadow: "0 12px 32px #1b35501f",
  };

  return (
    <div style={{ position: "relative" }}>
      <button className="icon-button notification-button" type="button" aria-label={t("topbar.notifications")} aria-expanded={open}
        onClick={() => { setOpen((value) => !value); if (!open) void refresh(); }}>
        ♧{unreadCount > 0 && <i />}
        {unreadCount > 0 && <span style={{ position: "absolute", top: "-7px", right: "-7px", minWidth: "16px", padding: "1px 4px", borderRadius: "99px", background: "#df775a", color: "white", fontSize: "9px", lineHeight: "14px" }}>{unreadCount > 99 ? "99+" : unreadCount}</span>}
      </button>
      {open && (
        <section style={panelStyle} aria-label={t("notifications.title", { ns: "budget" })}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: "8px", marginBottom: "8px", color: "var(--navy)", fontSize: "12px", fontWeight: 700 }}>
            <span>{t("notifications.title", { ns: "budget" })}</span>
            <span>{t("notifications.unreadCount", { ns: "budget", count: unreadCount })}</span>
          </div>
          {items.length === 0
            ? <p style={{ margin: 0, padding: "15px 4px", color: "var(--muted)", fontSize: "11px" }}>{t("notifications.empty", { ns: "budget" })}</p>
            : items.map((item) => (
              <button key={item.id} type="button" onClick={() => void markRead(item)}
                style={{ display: "block", width: "100%", padding: "10px 8px", border: 0, borderTop: "1px solid var(--line)", background: item.readAt ? "white" : "#f4f8fb", textAlign: "left", cursor: "pointer" }}>
                <span style={{ display: "block", color: "var(--ink)", fontSize: "11px", lineHeight: 1.45 }}>{messageFor(item)}</span>
                <time style={{ display: "block", marginTop: "5px", color: "var(--muted)", fontSize: "9px" }} dateTime={item.createdAt}>{new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(item.createdAt))}</time>
              </button>
            ))}
        </section>
      )}
    </div>
  );
}
