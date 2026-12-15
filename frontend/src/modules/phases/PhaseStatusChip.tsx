import { useTranslation } from "react-i18next";
import type { PhaseStatus } from "./types";

/** The phase status as a coloured label, e.g. "Në pritje të aprovimit". */
export function PhaseStatusChip({ status }: { status: PhaseStatus }) {
  const { t } = useTranslation("phases");
  return <span className={`phase-status phase-status-${status.toLowerCase()}`}>{t(`status.${status}`)}</span>;
}
