-- Module B (budget): planned amounts per phase and recorded expenses.
-- Runs after the shared users/projects tables and A's phases table.

CREATE TABLE phase_budgets (
    id INT AUTO_INCREMENT PRIMARY KEY,
    phase_id INT NOT NULL,
    planned_amount_cents INT NOT NULL,
    status VARCHAR(30) NOT NULL,
    UNIQUE KEY uq_phase_budgets_phase (phase_id),
    CONSTRAINT fk_phase_budgets_phase FOREIGN KEY (phase_id) REFERENCES phases (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE expenses (
    id INT AUTO_INCREMENT PRIMARY KEY,
    phase_id INT NOT NULL,
    amount_cents INT NOT NULL,
    category VARCHAR(120) NOT NULL,
    expense_date DATE NOT NULL,
    description TEXT NOT NULL,
    status VARCHAR(30) NOT NULL,
    dispute_reason TEXT NULL,
    invoice_id INT NULL,
    KEY idx_expenses_phase_date (phase_id, expense_date),
    KEY idx_expenses_invoice (invoice_id),
    CONSTRAINT fk_expenses_phase FOREIGN KEY (phase_id) REFERENCES phases (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
