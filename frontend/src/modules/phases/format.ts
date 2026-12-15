import type { TFunction } from "i18next";
import { ApiError } from "../../shared/ApiClient";
import i18n from "../../shared/i18n";

function locale(): string {
  return i18n.language === "sq" ? "sq-AL" : "en-GB";
}

/** 123456 cents → "€1,234.56" (or the Albanian form). */
export function formatMoney(cents: number): string {
  return new Intl.NumberFormat(locale(), { style: "currency", currency: "EUR" }).format(cents / 100);
}

/** "2026-12-11" → "11 Dec 2026". The date is read as local, so it never moves to the day before. */
export function formatDate(isoDate: string): string {
  return new Date(`${isoDate}T00:00:00`).toLocaleDateString(locale(), { day: "numeric", month: "short", year: "numeric" });
}

/** "2026-12-15T09:30:00Z" → the local date and time. */
export function formatDateTime(isoTime: string): string {
  return new Date(isoTime).toLocaleString(locale(), { dateStyle: "medium", timeStyle: "short" });
}

/** A message in the user's language for a failed request, chosen by the HTTP code. */
export function errorText(error: unknown, t: TFunction): string {
  const status = error instanceof ApiError ? error.status : 0;
  switch (status) {
    case 400:
      return t("errors.invalid");
    case 401:
      return t("errors.session");
    case 403:
      return t("errors.forbidden");
    case 404:
      return t("errors.notFound");
    case 409:
      return t("errors.conflict");
    default:
      return t("errors.generic");
  }
}
