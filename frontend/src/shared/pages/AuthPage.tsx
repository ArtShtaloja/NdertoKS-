import { FormEvent, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import i18n from "../i18n";

type AuthResponse = {
  token?: string;
  user?: { id: number; name: string; email: string };
  message?: string;
};

export function AuthPage() {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const isSignUp = location.pathname === "/signup";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (localStorage.getItem("ndertoks_token")) return <Navigate to="/" replace />;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const response = await fetch(`/api/auth/${isSignUp ? "register" : "login"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(isSignUp ? { name, email, phone, password } : { email, password }),
      });
      const result = (await response.json().catch(() => ({}))) as AuthResponse;
      if (!response.ok) throw new Error(result.message || t("auth.errors.requestFailed"));
      if (!result.token) throw new Error(t("auth.errors.invalidResponse"));

      localStorage.setItem("ndertoks_token", result.token);
      if (result.user) localStorage.setItem("ndertoks_user", JSON.stringify(result.user));
      navigate("/", { replace: true });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : t("auth.errors.requestFailed"));
    } finally {
      setIsSubmitting(false);
    }
  }

  const toggleLanguage = () => {
    void i18n.changeLanguage(i18n.language === "sq" ? "en" : "sq");
  };

  return (
    <main className="auth-page">
      <section className="auth-story" aria-label={t("auth.storyLabel")}>
        <Link className="auth-brand" to="/login">
          <span className="brand-mark" aria-hidden="true">⌂</span>
          <span>{t("app.name")}</span>
        </Link>
        <div className="auth-story-copy">
          <span className="auth-eyebrow">{t("auth.storyEyebrow")}</span>
          <h1>{t("auth.storyTitle")}</h1>
          <p>{t("auth.storyText")}</p>
        </div>
        <div className="auth-story-footer"><span className="auth-status-dot" />{t("auth.storyFooter")}</div>
      </section>

      <section className="auth-panel">
        <button className="language-button auth-language" type="button" onClick={toggleLanguage}>
          ◎ {i18n.language === "sq" ? "SQ" : "EN"}
        </button>
        <div className="auth-card">
          <span className="auth-eyebrow">{isSignUp ? t("auth.signupEyebrow") : t("auth.loginEyebrow")}</span>
          <h2>{isSignUp ? t("auth.signupTitle") : t("auth.loginTitle")}</h2>
          <p className="auth-subtitle">{isSignUp ? t("auth.signupText") : t("auth.loginText")}</p>

          <form className="auth-form" onSubmit={handleSubmit}>
            {isSignUp && <>
              <label>{t("auth.name")}<input autoComplete="name" required value={name} onChange={(event) => setName(event.target.value)} /></label>
              <label>{t("auth.phone")}<input autoComplete="tel" type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} /></label>
            </>}
            <label>{t("auth.email")}<input autoComplete="email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} /></label>
            <label>{t("auth.password")}<input autoComplete={isSignUp ? "new-password" : "current-password"} type="password" minLength={8} required value={password} onChange={(event) => setPassword(event.target.value)} /></label>
            {error && <p className="auth-error" role="alert">{error}</p>}
            <button className="button button-primary auth-submit" type="submit" disabled={isSubmitting}>
              {isSubmitting ? t("auth.pleaseWait") : isSignUp ? t("auth.createAccount") : t("auth.signIn")}
              <span aria-hidden="true">→</span>
            </button>
          </form>

          <p className="auth-switch">
            {isSignUp ? t("auth.haveAccount") : t("auth.needAccount")}{" "}
            <Link to={isSignUp ? "/login" : "/signup"}>{isSignUp ? t("auth.signIn") : t("auth.signUp")}</Link>
          </p>
          <p className="auth-footnote">{t("auth.securityNote")}</p>
        </div>
        <span className="auth-copyright">© {new Date().getFullYear()} {t("app.name")}</span>
      </section>
    </main>
  );
}
