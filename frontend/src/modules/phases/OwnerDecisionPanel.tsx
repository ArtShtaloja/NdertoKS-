import { useState } from "react";
import { useTranslation } from "react-i18next";
import { apiClient } from "../../shared/ApiClient";
import { errorText } from "./format";
import type { PhaseReview } from "./types";

/**
 * The owner's decision on a submitted phase: approve it, or send it back with a comment.
 * The server checks that the user is the owner; anyone else gets the "not allowed" message.
 */
export function OwnerDecisionPanel({ phaseId, onDecided }: { phaseId: number; onDecided: () => Promise<void> }) {
  const { t } = useTranslation("phases");
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function decide(action: "approve" | "request-correction") {
    if (action === "request-correction" && comment.trim() === "") {
      setError(t("decision.commentRequired"));
      return;
    }
    setSaving(true);
    setError("");
    try {
      await apiClient.post<PhaseReview>(`/phases/${phaseId}/${action}`, { comment });
      setComment("");
      await onDecided();
    } catch (decideError) {
      setError(errorText(decideError, t));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="phase-card phase-panel phase-decision">
      <h2>{t("decision.title")}</h2>
      <p className="phase-muted">{t("decision.hint")}</p>
      <label className="phase-field">
        <span>{t("decision.comment")}</span>
        <textarea value={comment} onChange={(event) => setComment(event.target.value)} maxLength={2000} rows={3} />
      </label>
      {error && <p className="phase-feedback">{error}</p>}
      <div className="phase-form-actions">
        <button className="button button-secondary" type="button" disabled={saving} onClick={() => void decide("request-correction")}>
          {t("decision.requestCorrection")}
        </button>
        <button className="button button-primary" type="button" disabled={saving} onClick={() => void decide("approve")}>
          {t("decision.approve")}
        </button>
      </div>
    </div>
  );
}
