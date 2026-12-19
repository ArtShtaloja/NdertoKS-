import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import i18n from "../i18n";
import { apiClient } from "../ApiClient";
import { getThemePreference, setThemePreference, type ThemePreference } from "../theme";
import "./settings.css";

type LanguagePreference = "sq" | "en";

export function SettingsPage() {
  const { t } = useTranslation();
  const [theme, setTheme] = useState<ThemePreference>(getThemePreference);
  // Read the language on every render, so the topbar SQ/EN toggle is reflected here too.
  const language: LanguagePreference = i18n.language.startsWith("sq") ? "sq" : "en";
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  function chooseTheme(value: ThemePreference) {
    setTheme(value);
    setThemePreference(value);
  }

  function chooseLanguage(value: LanguagePreference) {
    void i18n.changeLanguage(value);
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const currentPassword = String(data.get("currentPassword"));
    const newPassword = String(data.get("newPassword"));
    const confirmPassword = String(data.get("confirmPassword"));
    setPasswordMessage("");
    setPasswordError("");

    if (newPassword !== confirmPassword) {
      setPasswordError(t("settings.password.errors.mismatch"));
      return;
    }

    setSavingPassword(true);
    try {
      await apiClient.post<void>("/auth/change-password", { currentPassword, newPassword });
      form.reset();
      setPasswordMessage(t("settings.password.saved"));
    } catch (error) {
      setPasswordError(t("settings.password.errors.failed"));
    } finally {
      setSavingPassword(false);
    }
  }

  return (
    <section className="settings-page">
      <header className="settings-heading">
        <div>
          <span className="eyebrow">{t("settings.eyebrow")}</span>
          <h1>{t("settings.title")}</h1>
          <p>{t("settings.subtitle")}</p>
        </div>
      </header>

      <div className="settings-grid">
        <section className="settings-card">
          <div className="settings-card-heading">
            <span className="settings-card-icon" aria-hidden="true">◐</span>
            <div><h2>{t("settings.appearance.title")}</h2><p>{t("settings.appearance.description")}</p></div>
          </div>
          <div className="settings-option-list" role="group" aria-label={t("settings.appearance.title")}>
            {(["light", "dark"] as const).map((value) => (
              <label className={`settings-option${theme === value ? " selected" : ""}`} key={value}>
                <input type="radio" name="theme" value={value} checked={theme === value} onChange={() => chooseTheme(value)} />
                <span className={`settings-theme-preview ${value}`} aria-hidden="true"><i /><i /><i /></span>
                <span className="settings-option-copy"><strong>{t(`settings.appearance.${value}`)}</strong><small>{t(`settings.appearance.${value}Hint`)}</small></span>
                <span className="settings-radio-mark" aria-hidden="true" />
              </label>
            ))}
          </div>
        </section>

        <section className="settings-card">
          <div className="settings-card-heading">
            <span className="settings-card-icon" aria-hidden="true">◎</span>
            <div><h2>{t("settings.language.title")}</h2><p>{t("settings.language.description")}</p></div>
          </div>
          <div className="settings-language-options" role="group" aria-label={t("settings.language.title")}>
            <button className={`settings-language-choice${language === "sq" ? " selected" : ""}`} type="button" aria-pressed={language === "sq"} onClick={() => chooseLanguage("sq")}>
              <span className="settings-language-code">SQ</span><span><strong>{t("settings.language.albanian")}</strong><small>{t("settings.language.albanianHint")}</small></span>
            </button>
            <button className={`settings-language-choice${language === "en" ? " selected" : ""}`} type="button" aria-pressed={language === "en"} onClick={() => chooseLanguage("en")}>
              <span className="settings-language-code">EN</span><span><strong>{t("settings.language.english")}</strong><small>{t("settings.language.englishHint")}</small></span>
            </button>
          </div>
        </section>

        <section className="settings-card password-card">
          <div className="settings-card-heading">
            <span className="settings-card-icon" aria-hidden="true">⌑</span>
            <div><h2>{t("settings.password.title")}</h2><p>{t("settings.password.description")}</p></div>
          </div>
          <form className="settings-password-form" onSubmit={(event) => void changePassword(event)}>
            <label><span>{t("settings.password.current")}</span><input name="currentPassword" type="password" autoComplete="current-password" required maxLength={128} /></label>
            <div className="settings-password-row">
              <label><span>{t("settings.password.new")}</span><input name="newPassword" type="password" autoComplete="new-password" required minLength={8} maxLength={128} /></label>
              <label><span>{t("settings.password.confirm")}</span><input name="confirmPassword" type="password" autoComplete="new-password" required minLength={8} maxLength={128} /></label>
            </div>
            {passwordError && <p className="settings-feedback error" role="alert">{passwordError}</p>}
            {passwordMessage && <p className="settings-feedback success" role="status">{passwordMessage}</p>}
            <div className="settings-form-actions"><small>{t("settings.password.minimum")}</small><button className="button button-primary" type="submit" disabled={savingPassword}>{savingPassword ? t("settings.password.saving") : t("settings.password.submit")}</button></div>
          </form>
        </section>
      </div>
    </section>
  );
}
