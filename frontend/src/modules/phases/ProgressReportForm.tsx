import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { ApiError, apiClient } from "../../shared/ApiClient";
import { errorText } from "./format";
import type { ProgressReport } from "./types";

/** The server accepts at most 20 photo ids per report (PhaseController) and files up to 10 MB (B). */
const MAX_PHOTOS = 20;
const MAX_PHOTO_BYTES = 10 * 1024 * 1024;

/**
 * The company's progress report on a phase that is in progress or being corrected.
 * Each chosen photo is first uploaded to the project through B's document service, which returns its
 * id; then the report is saved with those ids. The server checks that every id is a photo of this project.
 */
export function ProgressReportForm({ phaseId, projectId, onSaved }: { phaseId: number; projectId: number; onSaved: () => Promise<void> }) {
  const { t } = useTranslation("phases");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function uploadPhoto(file: File): Promise<number> {
    const data = new FormData();
    data.set("projectId", String(projectId));
    data.set("category", "PHOTO");
    data.set("file", file);
    const uploaded = await apiClient.post<{ id: number }>("/budget/documents", data);
    return uploaded.id;
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const description = String(fields.get("description")).trim();
    const files = fields.getAll("photos").filter((item): item is File => item instanceof File && item.size > 0);
    setError("");

    // Check what the server would refuse before any photo is uploaded, so no photo is stored for nothing.
    if (description === "") {
      setError(t("errors.invalid"));
      return;
    }
    if (files.length > MAX_PHOTOS) {
      setError(t("report.tooManyPhotos", { max: MAX_PHOTOS }));
      return;
    }
    if (files.some((file) => file.size > MAX_PHOTO_BYTES)) {
      setError(t("report.photoError"));
      return;
    }

    setSaving(true);
    const photoIds: number[] = [];
    try {
      for (const file of files) photoIds.push(await uploadPhoto(file));
    } catch (uploadError) {
      const badFile = uploadError instanceof ApiError && uploadError.status === 400;
      setError(badFile ? t("report.photoError") : errorText(uploadError, t));
      setSaving(false);
      return;
    }

    try {
      await apiClient.post<ProgressReport>(`/phases/${phaseId}/reports`, { description, photoIds });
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
      <label className="phase-field phase-photo-field">
        <span>{t("report.photos")}</span>
        <input type="file" name="photos" accept="image/jpeg,image/png,image/webp" multiple />
        <small className="phase-muted">{t("report.photosHint")}</small>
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
