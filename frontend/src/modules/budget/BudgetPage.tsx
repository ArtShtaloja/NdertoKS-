import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router-dom";
import { apiClient } from "../../shared/ApiClient";
import "./budget.css";
import "./invoice-preview.css";

interface Project { id: number; name: string }
type Indicator = "WITHIN_BUDGET" | "NEAR_LIMIT" | "OVER_BUDGET";
type ExpenseStatus = "RECORDED" | "CONFIRMED" | "DISPUTED";
interface PhaseBudgetSummary { phaseId: number; phaseName: string; planned: number; spent: number; remaining: number; status: Indicator }
interface ProjectBudgetSummary { projectId: number; planned: number; spent: number; remaining: number; phases: PhaseBudgetSummary[]; categories: Array<{ category: string; amountCents: number }> }
interface Expense { id: number; phaseId: number; amountCents: number; category: string; date: string; description: string; status: ExpenseStatus; disputeReason: string | null; invoiceId: number | null }
interface ExpenseFormData { amountCents: number; category: string; date: string; description: string }
interface Member { userId: number; role: string; status: string }
interface PhaseOverview { phases: Array<{ phase: { id: number; status: string } }> }

function getStoredUserId(): number | null {
  try {
    const user = JSON.parse(localStorage.getItem("ndertoks_user") ?? "{}") as { id?: number };
    return typeof user.id === "number" ? user.id : null;
  } catch {
    return null;
  }
}

export function BudgetPage() {
  const { t, i18n } = useTranslation("budget");
  const [searchParams, setSearchParams] = useSearchParams();
  const urlProjectId = Number(searchParams.get("projectId"));
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectId, setProjectId] = useState(Number.isInteger(urlProjectId) && urlProjectId > 0 ? urlProjectId : 0);
  // The viewer's role in the selected project decides which actions are shown.
  const [role, setRole] = useState<string | null>(null);
  // Approved phases have a closed budget, so their budget and expenses can no longer change.
  const [approvedPhaseIds, setApprovedPhaseIds] = useState<Set<number>>(new Set());
  const [summary, setSummary] = useState<ProjectBudgetSummary | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loadError, setLoadError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState(false);
  const [showExpenseForm, setShowExpenseForm] = useState(false);
  const [invoicePreview, setInvoicePreview] = useState<{ url: string; mimeType: string } | null>(null);

  useEffect(() => {
    const url = invoicePreview?.url;
    return () => { if (url) URL.revokeObjectURL(url); };
  }, [invoicePreview?.url]);

  const money = useMemo(() => new Intl.NumberFormat(i18n.resolvedLanguage === "sq" ? "sq-XK" : "en-IE", {
    style: "currency", currency: "EUR", minimumFractionDigits: 2,
  }), [i18n.resolvedLanguage]);

  const load = useCallback(async (selectedProjectId: number) => {
    if (!selectedProjectId) return;
    setLoadError("");
    try {
      const [budget, rows] = await Promise.all([
        apiClient.get<ProjectBudgetSummary>(`/budget/projects/${selectedProjectId}/summary`),
        apiClient.get<Expense[]>(`/budget/projects/${selectedProjectId}/expenses`),
      ]);
      setSummary(budget);
      setExpenses(rows);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : t("errors.load"));
    }
  }, [t]);

  useEffect(() => {
    apiClient.get<Project[]>("/projects").then((rows) => {
      setProjects(rows);
      if (!projectId && rows.length > 0) {
        setProjectId(rows[0].id);
        setSearchParams({ projectId: String(rows[0].id) }, { replace: true });
      }
    }).catch((error: unknown) => setLoadError(error instanceof Error ? error.message : t("errors.projects")));
  }, [projectId, setSearchParams, t]);

  useEffect(() => { void load(projectId); }, [load, projectId]);

  // A search-only navigation (global search, Back/Forward) keeps this page mounted, so copy the URL project into the state.
  useEffect(() => {
    if (Number.isInteger(urlProjectId) && urlProjectId > 0 && urlProjectId !== projectId) {
      setProjectId(urlProjectId);
      setSummary(null);
      setExpenses([]);
      setShowExpenseForm(false);
    }
  }, [urlProjectId]);

  useEffect(() => {
    if (!projectId) return;
    let cancelled = false;
    setRole(null);
    setApprovedPhaseIds(new Set());
    const userId = getStoredUserId();
    apiClient.get<Member[]>(`/projects/${projectId}/members`)
      .then((members) => { if (!cancelled) setRole(members.find((member) => member.userId === userId && member.status === "ACTIVE")?.role ?? null); })
      .catch(() => { if (!cancelled) setRole(null); });
    apiClient.get<PhaseOverview>(`/phases?projectId=${projectId}`)
      .then((overview) => { if (!cancelled) setApprovedPhaseIds(new Set(overview.phases.filter(({ phase }) => phase.status === "APPROVED").map(({ phase }) => phase.id))); })
      .catch(() => { if (!cancelled) setApprovedPhaseIds(new Set()); });
    return () => { cancelled = true; };
  }, [projectId]);

  function chooseProject(value: string) {
    const nextId = Number(value);
    setProjectId(nextId);
    setSummary(null);
    setExpenses([]);
    setSearchParams(nextId ? { projectId: String(nextId) } : {}, { replace: true });
  }

  async function updateBudget(phaseId: number, event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const amountCents = Math.round(Number(new FormData(form).get("plannedEuros")) * 100);
    setBusy(true); setFeedback("");
    try {
      await apiClient.put(`/budget/phases/${phaseId}/budget`, { amountCents });
      setFeedback(t("feedback.budgetSaved"));
      await load(projectId);
    } catch (error) { setFeedback(error instanceof Error ? error.message : t("errors.save")); }
    finally { setBusy(false); }
  }

  async function submitExpense(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const phaseId = Number(data.get("phaseId"));
    const values: ExpenseFormData = {
      amountCents: Math.round(Number(data.get("amountEuros")) * 100),
      category: String(data.get("category")),
      date: String(data.get("date")),
      description: String(data.get("description")),
    };
    setBusy(true); setFeedback("");
    try {
      const invoice = data.get("invoice");
      let invoiceId: number | undefined;
      if (invoice instanceof File && invoice.size > 0) {
        const uploadData = new FormData();
        uploadData.set("projectId", String(projectId));
        uploadData.set("category", "INVOICE");
        uploadData.set("file", invoice);
        const uploaded = await apiClient.post<{ id: number }>("/budget/documents", uploadData);
        invoiceId = uploaded.id;
      }
      await apiClient.post(`/budget/phases/${phaseId}/expenses`, { ...values, ...(invoiceId ? { invoiceId } : {}) });
      form.reset(); setShowExpenseForm(false); setFeedback(t("feedback.expenseSaved"));
      await load(projectId);
    } catch (error) { setFeedback(error instanceof Error ? error.message : t("errors.save")); }
    finally { setBusy(false); }
  }

  async function reviewExpense(expenseId: number, action: "confirm" | "dispute") {
    const reason = action === "dispute" ? window.prompt(t("actions.disputePrompt"))?.trim() : "";
    if (action === "dispute" && !reason) return;
    setBusy(true); setFeedback("");
    try {
      if (action === "confirm") await apiClient.post(`/budget/expenses/${expenseId}/confirm`);
      else await apiClient.post(`/budget/expenses/${expenseId}/dispute`, { reason });
      setFeedback(t(action === "confirm" ? "feedback.confirmed" : "feedback.disputed"));
      await load(projectId);
    } catch (error) { setFeedback(error instanceof Error ? error.message : t("errors.save")); }
    finally { setBusy(false); }
  }

  async function viewInvoice(invoiceId: number) {
    setFeedback("");
    try {
      const token = localStorage.getItem("ndertoks_token");
      if (!token) throw new Error(t("errors.invoice"));
      const response = await fetch(`/api/budget/documents/${invoiceId}/content`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error(t("errors.invoice"));
      const file = await response.blob();
      setInvoicePreview({ url: URL.createObjectURL(file), mimeType: file.type });
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : t("errors.invoice"));
    }
  }

  async function correctExpense(expenseId: number, event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true); setFeedback("");
    try {
      await apiClient.put(`/budget/expenses/${expenseId}`, {
        amountCents: Math.round(Number(data.get("amountEuros")) * 100),
        category: String(data.get("category")), date: String(data.get("date")), description: String(data.get("description")),
      });
      setFeedback(t("feedback.corrected"));
      await load(projectId);
    } catch (error) { setFeedback(error instanceof Error ? error.message : t("errors.save")); }
    finally { setBusy(false); }
  }

  const selectedProject = projects.find((project) => project.id === projectId);
  // Today's local date (toISOString would give the UTC date, which is yesterday just after midnight).
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

  return (
    <section className="budget-page">
      <div className="budget-heading">
        <div><div className="budget-eyebrow">{t("eyebrow")}</div><h1>{t("title")}</h1><p>{t("subtitle")}</p></div>
        <div className="budget-heading-actions">
          <label className="budget-project-select"><span>{t("project")}</span>
            <select value={projectId || ""} onChange={(event) => chooseProject(event.target.value)}>
              <option value="" disabled>{t("chooseProject")}</option>
              {projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
            </select>
          </label>
          {projectId > 0 && role === "COMPANY" && <button className="button button-primary" type="button" onClick={() => setShowExpenseForm((open) => !open)}>{showExpenseForm ? t("actions.close") : t("actions.addExpense")}</button>}
        </div>
      </div>

      {loadError && <div className="budget-message error">{loadError}</div>}
      {!loadError && projects.length === 0 && <div className="budget-message">{t("empty.noProjects")} <Link to="/projects">{t("empty.openProjects")}</Link></div>}
      {!loadError && projects.length > 0 && projectId > 0 && !summary && <div className="budget-message">{t("loading")}</div>}

      {feedback && <div className="budget-feedback" role="status">{feedback}</div>}
      {showExpenseForm && summary && role === "COMPANY" && (
        <form className="budget-panel budget-form" onSubmit={(event) => void submitExpense(event)}>
          <div className="budget-panel-heading"><h2>{t("expenseForm.title")}</h2></div>
          <div className="budget-form-grid">
            <label><span>{t("expenseForm.phase")}</span><select name="phaseId" required defaultValue=""><option value="" disabled>{t("expenseForm.choosePhase")}</option>{summary.phases.filter((phase) => !approvedPhaseIds.has(phase.phaseId)).map((phase) => <option key={phase.phaseId} value={phase.phaseId}>{phase.phaseName}</option>)}</select></label>
            <label><span>{t("expenseForm.amount")}</span><input name="amountEuros" type="number" min="0.01" step="0.01" required /></label>
            <label><span>{t("expenseForm.category")}</span><input name="category" maxLength={120} required /></label>
            <label><span>{t("expenseForm.date")}</span><input name="date" type="date" required defaultValue={today} /></label>
            <label className="full"><span>{t("expenseForm.description")}</span><textarea name="description" maxLength={5000} required rows={3} /></label>
            <label className="full"><span>{t("expenseForm.invoice")}</span><input name="invoice" type="file" accept="application/pdf,image/jpeg,image/png" /></label>
          </div>
          <div className="budget-form-actions"><button className="button button-primary" type="submit" disabled={busy}>{t("actions.saveExpense")}</button></div>
        </form>
      )}

      {summary && (
        <>
          <div className="budget-total-grid">
            <article className="budget-total-card"><span>{t("totals.planned")}</span><strong>{money.format(summary.planned / 100)}</strong></article>
            <article className="budget-total-card"><span>{t("totals.spent")}</span><strong>{money.format(summary.spent / 100)}</strong></article>
            <article className="budget-total-card"><span>{t("totals.remaining")}</span><strong>{money.format(summary.remaining / 100)}</strong></article>
          </div>

          <div className="budget-panel">
            <div className="budget-panel-heading"><div><h2>{t("phaseBudgets.title")}</h2><span>{selectedProject?.name}</span></div></div>
            {summary.phases.length === 0 ? <p className="budget-muted">{t("empty.noPhases")}</p> : (
              <div className="budget-table-wrap"><table className="budget-table"><thead><tr><th>{t("phaseBudgets.phase")}</th><th>{t("totals.planned")}</th><th>{t("totals.spent")}</th><th>{t("totals.remaining")}</th><th>{t("phaseBudgets.status")}</th>{role === "OWNER" && <th>{t("phaseBudgets.setBudget")}</th>}</tr></thead>
                <tbody>{summary.phases.map((phase) => <tr key={phase.phaseId}>
                  <td><strong>{phase.phaseName}</strong></td><td>{money.format(phase.planned / 100)}</td><td>{money.format(phase.spent / 100)}</td><td>{money.format(phase.remaining / 100)}</td>
                  <td><span className={`budget-status ${phase.status.toLowerCase()}`}>{t(`status.${phase.status}`)}</span></td>
                  {role === "OWNER" && <td>{approvedPhaseIds.has(phase.phaseId) ? <span className="budget-muted">{t("phaseBudgets.closed")}</span> : <form className="budget-inline-form" onSubmit={(event) => void updateBudget(phase.phaseId, event)}><input aria-label={t("phaseBudgets.newAmount", { phase: phase.phaseName })} name="plannedEuros" type="number" min="0.01" step="0.01" defaultValue={phase.planned ? (phase.planned / 100).toFixed(2) : ""} required /><button className="button button-small" type="submit" disabled={busy}>{t("actions.set")}</button></form>}</td>}
                </tr>)}</tbody></table></div>
            )}
          </div>

          <div className="budget-panel">
            <div className="budget-panel-heading"><div><h2>{t("expenses.title")}</h2><span>{t("expenses.count", { count: expenses.length })}</span></div></div>
            {expenses.length === 0 ? <p className="budget-muted">{t("empty.noExpenses")}</p> : <div className="budget-expense-list">
              {expenses.map((expense) => <article key={expense.id} className="budget-expense-row">
                <div className="budget-expense-main"><strong>{expense.description}</strong><span>{expense.category} · {expense.date} · {summary.phases.find((phase) => phase.phaseId === expense.phaseId)?.phaseName ?? t("expenses.phaseUnknown")}</span>{expense.disputeReason && <small>{t("expenses.disputeReason", { reason: expense.disputeReason })}</small>}{expense.invoiceId && <button className="button button-small budget-invoice-link" type="button" onClick={() => void viewInvoice(expense.invoiceId!)}>{t("actions.viewInvoice")}</button>}</div>
                <strong className="budget-expense-amount">{money.format(expense.amountCents / 100)}</strong>
                <span className={`budget-status ${expense.status.toLowerCase()}`}>{t(`expenseStatus.${expense.status}`)}</span>
                {expense.status === "RECORDED" && role === "OWNER" && <div className="budget-expense-actions"><button className="button button-small" type="button" disabled={busy} onClick={() => void reviewExpense(expense.id, "confirm")}>{t("actions.confirm")}</button><button className="button button-small button-dispute" type="button" disabled={busy} onClick={() => void reviewExpense(expense.id, "dispute")}>{t("actions.dispute")}</button></div>}
                {expense.status === "DISPUTED" && role === "COMPANY" && approvedPhaseIds.has(expense.phaseId) && <small className="budget-muted">{t("phaseBudgets.closed")}</small>}
                {expense.status === "DISPUTED" && role === "COMPANY" && !approvedPhaseIds.has(expense.phaseId) && <details className="budget-correction"><summary>{t("actions.correct")}</summary><form onSubmit={(event) => void correctExpense(expense.id, event)}><input name="amountEuros" aria-label={t("expenseForm.amount")} type="number" min="0.01" step="0.01" defaultValue={(expense.amountCents / 100).toFixed(2)} required /><input name="category" aria-label={t("expenseForm.category")} defaultValue={expense.category} maxLength={120} required /><input name="date" aria-label={t("expenseForm.date")} type="date" defaultValue={expense.date} required /><input name="description" aria-label={t("expenseForm.description")} defaultValue={expense.description} required /><button className="button button-small" type="submit" disabled={busy}>{t("actions.saveCorrection")}</button></form></details>}
              </article>)}
            </div>}
          </div>

          {summary.categories.length > 0 && <div className="budget-panel"><div className="budget-panel-heading"><h2>{t("categories.title")}</h2></div><div className="budget-category-list">{summary.categories.map((category) => <div key={category.category}><span>{category.category}</span><strong>{money.format(category.amountCents / 100)}</strong></div>)}</div></div>}
        </>
      )}
      {invoicePreview && (
        <div className="budget-invoice-backdrop" role="presentation">
          <section className="budget-invoice-dialog" role="dialog" aria-modal="true" aria-label={t("invoicePreview.title")}>
            <header><h2>{t("invoicePreview.title")}</h2><button className="button button-small" type="button" onClick={() => setInvoicePreview(null)}>{t("actions.close")}</button></header>
            {invoicePreview.mimeType === "application/pdf"
              ? <iframe title={t("invoicePreview.title")} src={invoicePreview.url} />
              : <img src={invoicePreview.url} alt={t("invoicePreview.imageAlt")} />}
          </section>
        </div>
      )}
    </section>
  );
}
