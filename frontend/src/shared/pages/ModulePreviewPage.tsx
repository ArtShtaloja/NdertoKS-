import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export type ModuleKey = "projects" | "phases" | "budget" | "tasks";

type ModulePreviewPageProps = { moduleKey: ModuleKey };

export function ModulePreviewPage({ moduleKey }: ModulePreviewPageProps) {
  const { t } = useTranslation();
  const title = t(`modules.${moduleKey}.title`);
  const items = t(`modules.${moduleKey}.previewItems`, { returnObjects: true }) as string[];

  return (
    <section className="module-preview-page">
      <div className="page-heading">
        <div><div className="eyebrow">{t("modulePreview.eyebrow")}</div><h1>{title}</h1><p>{t(`modules.${moduleKey}.description`)}</p></div>
        <Link className="button button-primary" to="/">{t("modulePreview.backToOverview")}</Link>
      </div>
      <div className="preview-banner">
        <span className="preview-symbol">{t(`modules.${moduleKey}.icon`)}</span>
        <div><strong>{t("modulePreview.title")}</strong><p>{t("modulePreview.description")}</p></div>
        <span className="status-chip status-neutral">{t("modulePreview.designStatus")}</span>
      </div>
      <div className="preview-grid">
        {items.map((item, index) => (
          <article className="preview-card" key={item}>
            <span className="preview-number">0{index + 1}</span>
            <h2>{item}</h2>
            <p>{t("modulePreview.sampleCardDescription")}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
