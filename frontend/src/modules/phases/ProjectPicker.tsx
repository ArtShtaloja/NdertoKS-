import { useEffect, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { apiClient } from "../../shared/ApiClient";
import type { ProjectOption } from "./types";

/** Shown on /phases before a project is chosen. The list comes from D's projects module. */
export function ProjectPicker({ onPick }: { onPick: (projectId: number) => void }) {
  const { t } = useTranslation("phases");
  const [projects, setProjects] = useState<ProjectOption[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    apiClient
      .get<ProjectOption[]>("/projects")
      .then(setProjects)
      .catch(() => setFailed(true));
  }, []);

  function openById(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const projectId = Number(new FormData(event.currentTarget).get("projectId"));
    if (Number.isInteger(projectId) && projectId > 0) onPick(projectId);
  }

  return (
    <section className="phases-page">
      <div className="phases-heading">
        <div>
          <div className="eyebrow">{t("eyebrow")}</div>
          <h1>{t("picker.title")}</h1>
          <p>{t("picker.subtitle")}</p>
        </div>
      </div>

      {projects && projects.length > 0 && (
        <div className="phase-project-list">
          {projects.map((project) => (
            <Link key={project.id} className="phase-project-link" to={`/phases?projectId=${project.id}`}>
              <strong>{project.name}</strong>
              <span>{t("picker.open")} →</span>
            </Link>
          ))}
        </div>
      )}
      {projects && projects.length === 0 && <div className="phase-empty">{t("picker.noProjects")}</div>}
      {failed && <div className="phase-empty">{t("picker.loadFailed")}</div>}

      <form className="phase-card phase-open-form" onSubmit={openById}>
        <label htmlFor="phase-project-id">{t("picker.byId")}</label>
        <input id="phase-project-id" name="projectId" type="number" min={1} required />
        <button className="button button-primary" type="submit">{t("picker.open")}</button>
      </form>
    </section>
  );
}
