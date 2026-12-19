
INSERT INTO phase_budgets (phase_id, planned_amount_cents, status)
SELECT ph.id,
       CASE ph.name
           WHEN 'Themelet' THEN 1500000
           WHEN 'Muret' THEN 3000000
           WHEN 'Çatia' THEN 4000000
       END,
       'OPEN'
FROM phases ph
JOIN projects demo_project ON demo_project.id = ph.project_id AND demo_project.name = 'Shtëpia Demo'
JOIN project_members owner_member
  ON owner_member.project_id = ph.project_id
 AND owner_member.role = 'OWNER'
 AND owner_member.status = 'ACTIVE'
JOIN users demo_owner
  ON demo_owner.id = owner_member.user_id
 AND demo_owner.email = 'owner@ndertoks.test'
WHERE ph.name IN ('Themelet', 'Muret', 'Çatia')
  AND NOT EXISTS (
      SELECT 1 FROM phase_budgets existing_budget WHERE existing_budget.phase_id = ph.id
  );

INSERT INTO expenses (phase_id, amount_cents, category, expense_date, description, status, dispute_reason, invoice_id)
SELECT ph.id, demo_expense.amount_cents, demo_expense.category, CURRENT_DATE, demo_expense.description,
       'RECORDED', NULL, invoice.id
FROM (
    SELECT 'Themelet' AS phase_name, 1200000 AS amount_cents, 'Materials' AS category,
           'Demo expense: cement delivery' AS description
    UNION ALL
    SELECT 'Themelet', 180000, 'Transport', 'Demo expense: material transport'
    UNION ALL
    SELECT 'Muret', 1000000, 'Materials', 'Demo expense: wall materials'
    UNION ALL
    SELECT 'Çatia', 750000, 'Materials', 'Demo expense: roof materials'
) demo_expense
JOIN phases ph ON ph.name = demo_expense.phase_name
JOIN projects demo_project ON demo_project.id = ph.project_id AND demo_project.name = 'Shtëpia Demo'
JOIN project_members owner_member
  ON owner_member.project_id = ph.project_id
 AND owner_member.role = 'OWNER'
 AND owner_member.status = 'ACTIVE'
JOIN users demo_owner
  ON demo_owner.id = owner_member.user_id
 AND demo_owner.email = 'owner@ndertoks.test'
LEFT JOIN documents invoice ON invoice.project_id = ph.project_id AND invoice.category = 'INVOICE'
 AND invoice.stored_name = 'demo-invoice.pdf'
WHERE NOT EXISTS (
    SELECT 1 FROM expenses existing_expense
    WHERE existing_expense.phase_id = ph.id
      AND existing_expense.description = demo_expense.description
);

INSERT INTO notifications (user_id, project_id, phase_id, type, percent)
SELECT recipient.user_id, ph.project_id, ph.id, 'BUDGET_THRESHOLD', 80
FROM phases ph
JOIN projects demo_project ON demo_project.id = ph.project_id AND demo_project.name = 'Shtëpia Demo'
JOIN project_members owner_member
  ON owner_member.project_id = ph.project_id
 AND owner_member.role = 'OWNER'
 AND owner_member.status = 'ACTIVE'
JOIN users demo_owner
  ON demo_owner.id = owner_member.user_id
 AND demo_owner.email = 'owner@ndertoks.test'
JOIN project_members recipient
  ON recipient.project_id = ph.project_id
 AND recipient.role IN ('OWNER', 'COMPANY')
 AND recipient.status = 'ACTIVE'
WHERE ph.name = 'Themelet'
  AND NOT EXISTS (
      SELECT 1 FROM notifications existing_notification
      WHERE existing_notification.user_id = recipient.user_id
        AND existing_notification.phase_id = ph.id
        AND existing_notification.type = 'BUDGET_THRESHOLD'
        AND existing_notification.percent = 80
  );
