import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { apiClient } from "../../shared/ApiClient";
import { errorText } from "./format";
import type { ProgressReport } from "./types";

/**
 * The company's progress report on a phase that is in progress or being corrected.
 * Photos are sent as ids from B's upload service; until that service exists the list is empty.
 */
export function ProgressReportForm({ phaseId, onSaved }: { phaseId: number; onSaved: () => Promise<void> }) {
  const { t } = useTranslation("phases");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setSaving(true);
    setError("");
    try {
      await apiClient.post<ProgressReport>(`/phases/${phaseId}/reports`, {
        description: String(new FormData(form).get("description")),
        photoIds: [],
      });
      form.reset();
      await onSaved();
    } catch (saveError) {
      setError(errorText(saveError, t));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="phase-card phase-panel" onSubmit={save}>
      <h2>{t("report.title")}</h2>
      <label className="phase-field">
        <span>{t("report.description")}</span>
        <textarea name="description" required maxLength={2000} rows={4} placeholder={t("report.placeholder")} />
      </label>
      {error && <p className="phase-feedback">{error}</p>}
      <div className="phase-form-actions">
        <button className="button button-primary" type="submit" disabled={saving}>
          {saving ? t("actions.saving") : t("report.send")}
        </button>
      </div>
    </form>
  );
}
