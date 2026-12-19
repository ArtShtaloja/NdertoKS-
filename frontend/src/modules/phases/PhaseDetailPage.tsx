import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router-dom";
import { apiClient } from "../../shared/ApiClient";
import { errorText, formatDate, formatDateTime, formatMoney } from "./format";
import { OwnerDecisionPanel } from "./OwnerDecisionPanel";
import { PhaseStatusChip } from "./PhaseStatusChip";
import { ProgressReportForm } from "./ProgressReportForm";
import { ReportPhotos } from "./ReportPhotos";
import type { Phase, PhaseDetail } from "./types";
import "./phases.css";

/**
 * /phases/:phaseId: everything about one phase in one place (SAD §5.2, the owner abroad): reports,
 * the owner's decisions, tasks and costs. The buttons follow the phase status (DDD §1.2 T) and the
 * viewer's role in the project: the company works on the phase, the owner decides. The server still
 * checks every action.
 */
export function PhaseDetailPage() {
  const { t } = useTranslation("phases");
  const phaseId = Number(useParams().phaseId);
  const [detail, setDetail] = useState<PhaseDetail | null>(null);
  const [currentProjectRole, setCurrentProjectRole] = useState<string | null>(null);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoadError("");
    let phaseDetail: PhaseDetail;
    try {
      phaseDetail = await apiClient.get<PhaseDetail>(`/phases/${phaseId}`);
    } catch (error) {
      setLoadError(errorText(error, t));
      return;
    }
    // The viewer's role in this project. If it cannot be read, the page still shows, without the buttons.
    let role: string | null = null;
    try {
      const members = await apiClient.get<Array<{ userId: number; role: string; status: string }>>(`/projects/${phaseDetail.phase.projectId}/members`);
      const currentUser = JSON.parse(localStorage.getItem("ndertoks_user") ?? "{}") as { id?: number };
      role = members.find((member) => member.userId === currentUser.id && member.status === "ACTIVE")?.role ?? null;
    } catch {
      role = null;
    }
    // Phase and role change together, so a phase never shows with the role of the previous project.
    setDetail(phaseDetail);
    setCurrentProjectRole(role);
  }, [phaseId, t]);

  useEffect(() => {
    void load();
  }, [load]);

  async function changeStatus(action: "start" | "submit") {
    setBusy(true);
    setActionError("");
    try {
      await apiClient.post<Phase>(`/phases/${phaseId}/${action}`);
      await load();
    } catch (error) {
      setActionError(errorText(error, t));
    } finally {
      setBusy(false);
    }
  }

  if (loadError) return <section className="phases-page"><div className="phase-empty error">{loadError}</div></section>;
  if (!detail) return <section className="phases-page"><div className="phase-empty">{t("loading")}</div></section>;

  const { phase, reports, reviews, tasks, costs } = detail;
  const working = phase.status === "IN_PROGRESS" || phase.status === "CORRECTION_REQUESTED";
  const lastCorrection = phase.status === "CORRECTION_REQUESTED" ? reviews.find((review) => review.decision === "CORRECTION_REQUESTED") : undefined;

  return (
    <section className="phases-page">
      <Link className="phase-back-link" to={`/phases?projectId=${phase.projectId}`}>← {t("detail.back")}</Link>
      <div className="phases-heading">
        <div>
          <div className="eyebrow">{t("detail.eyebrow", { order: phase.order })}</div>
          <h1>{phase.name}</h1>
          <p>{formatDate(phase.plannedStart)} – {formatDate(phase.plannedEnd)}</p>
        </div>
        <div className="phases-heading-actions">
          <PhaseStatusChip status={phase.status} />
          {phase.status === "NOT_STARTED" && currentProjectRole === "COMPANY" && (
            <button className="button button-primary" type="button" disabled={busy} onClick={() => void changeStatus("start")}>
              {t("actions.start")}
            </button>
          )}
          {working && currentProjectRole === "COMPANY" && (
            <button className="button button-primary" type="button" disabled={busy} onClick={() => void changeStatus("submit")}>
              {t("actions.submit")}
            </button>
          )}
        </div>
      </div>

      {actionError && <p className="phase-feedback">{actionError}</p>}
      {lastCorrection && (
        <div className="phase-notice">
          <strong>{t("detail.correctionAsked")}</strong>
          <p>{lastCorrection.comment}</p>
        </div>
      )}
      {phase.status === "AWAITING_APPROVAL" && currentProjectRole === "OWNER" && <OwnerDecisionPanel phaseId={phase.id} onDecided={load} />}
      {phase.status === "APPROVED" && <div className="phase-notice success">{t("detail.approved")}</div>}

      <div className="phase-detail-grid">
        <div className="phase-detail-main">
          {working && currentProjectRole === "COMPANY" && <ProgressReportForm phaseId={phase.id} projectId={phase.projectId} onSaved={load} />}

          <div className="phase-card phase-panel">
            <h2>{t("detail.reports")}</h2>
            {reports.length === 0 && <p className="phase-muted">{t("detail.noReports")}</p>}
            {reports.map((report) => (
              <article key={report.id} className="phase-entry">
                <p>{report.description}</p>
                <ReportPhotos photoIds={report.photoIds} />
                <span className="phase-muted">
                  {formatDateTime(report.createdAt)}
                  {report.photoIds.length > 0 && ` · ${t("detail.photos", { count: report.photoIds.length })}`}
                </span>
              </article>
            ))}
          </div>
        </div>

        <aside className="phase-detail-side">
          <div className="phase-card phase-panel">
            <h2>{t("tasks.title")}</h2>
            <dl className="phase-facts">
              <dt>{t("tasks.done")}</dt><dd>{tasks.done} / {tasks.total}</dd>
              <dt>{t("tasks.open")}</dt><dd>{tasks.open}</dd>
              <dt>{t("tasks.late")}</dt><dd className={tasks.overdue > 0 ? "phase-warning" : undefined}>{tasks.overdue}</dd>
            </dl>
          </div>

          {costs && (
            <div className="phase-card phase-panel">
              <h2>{t("costs.title")}</h2>
              <dl className="phase-facts">
                <dt>{t("costs.planned")}</dt><dd>{formatMoney(costs.planned)}</dd>
                <dt>{t("costs.spent")}</dt><dd>{formatMoney(costs.spent)}</dd>
                <dt>{t("costs.remaining")}</dt><dd>{formatMoney(costs.remaining)}</dd>
              </dl>
              <span className={`phase-budget phase-budget-${costs.status.toLowerCase()}`}>{t(`costs.status.${costs.status}`)}</span>
            </div>
          )}

          <div className="phase-card phase-panel">
            <h2>{t("detail.decisions")}</h2>
            {reviews.length === 0 && <p className="phase-muted">{t("detail.noDecisions")}</p>}
            {reviews.map((review) => (
              <article key={review.id} className="phase-entry">
                <strong className={review.decision === "APPROVED" ? "phase-good" : "phase-warning"}>
                  {t(`decision.${review.decision}`)}
                </strong>
                <p>{review.comment || t("decision.noComment")}</p>
                <span className="phase-muted">{formatDateTime(review.decidedAt)}</span>
              </article>
            ))}
          </div>
        </aside>
      </div>
    </section>
  );
}
