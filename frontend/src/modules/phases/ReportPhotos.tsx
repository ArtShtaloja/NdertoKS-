import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { apiClient } from "../../shared/ApiClient";

/**
 * The photos of one progress report. A plain <img src> cannot send the login token, so each photo is
 * downloaded with the token through B's document service and shown from a temporary browser URL,
 * which is released again when the list changes or the page closes.
 */
export function ReportPhotos({ photoIds }: { photoIds: number[] }) {
  const { t } = useTranslation("phases");
  const [photos, setPhotos] = useState<Array<{ number: number; url: string }>>([]);
  const idsKey = photoIds.join(",");

  useEffect(() => {
    const ids = idsKey ? idsKey.split(",").map(Number) : [];
    let cancelled = false;
    let created: Array<{ number: number; url: string }> = [];

    // Each photo keeps its number in the report, even if another photo fails to load.
    void Promise.all(ids.map(async (id, index) => {
      try {
        return { number: index + 1, url: URL.createObjectURL(await apiClient.getBlob(`/budget/documents/${id}/content`)) };
      } catch {
        return null;
      }
    })).then((results) => {
      created = results.filter((photo): photo is { number: number; url: string } => photo !== null);
      if (cancelled) {
        created.forEach((photo) => URL.revokeObjectURL(photo.url));
        return;
      }
      setPhotos(created);
    });

    return () => {
      cancelled = true;
      created.forEach((photo) => URL.revokeObjectURL(photo.url));
    };
  }, [idsKey]);

  if (photos.length === 0) return null;
  return (
    <div className="phase-photos">
      {photos.map((photo) => (
        <a key={photo.url} href={photo.url} target="_blank" rel="noreferrer">
          <img src={photo.url} alt={t("detail.photoAlt", { index: photo.number })} />
        </a>
      ))}
    </div>
  );
}
