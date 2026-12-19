INSERT INTO projects (name, address, municipality, start_date, planned_end_date)
SELECT 'Ndërtimi i objektit banesor “Dardania”', 'Rruga B', 'Prishtinë', '2026-01-05', '2027-06-30'
WHERE NOT EXISTS (SELECT 1 FROM projects WHERE name = 'Ndërtimi i objektit banesor “Dardania”');

INSERT INTO project_members (project_id, user_id, role, status)
SELECT p.id, u.id, fixture.role, 'ACTIVE'
FROM (SELECT 'owner@ndertoks.test' AS email, 'OWNER' AS role
      UNION ALL SELECT 'company@ndertoks.test', 'COMPANY'
      UNION ALL SELECT 'architect@ndertoks.test', 'ARCHITECT'
      UNION ALL SELECT 'worker@ndertoks.test', 'WORKER') fixture
JOIN users u ON u.email = fixture.email
JOIN projects p ON p.name = 'Ndërtimi i objektit banesor “Dardania”'
WHERE NOT EXISTS (SELECT 1 FROM project_members pm WHERE pm.project_id = p.id AND pm.user_id = u.id);

UPDATE project_members worker
INNER JOIN (
    SELECT project_id, MIN(id) AS company_member_id FROM project_members
    WHERE role = 'COMPANY' AND status = 'ACTIVE' GROUP BY project_id HAVING COUNT(*) = 1
) company ON company.project_id = worker.project_id
SET worker.company_member_id = company.company_member_id
WHERE worker.role = 'WORKER' AND worker.status = 'ACTIVE' AND worker.company_member_id IS NULL;

INSERT INTO documents (project_id, uploaded_by, original_name, stored_name, mime_type, category, size_bytes)
SELECT p.id, u.id, fixture.original_name, fixture.stored_name, 'image/jpeg', 'PHOTO', fixture.size_bytes
FROM (SELECT 'Pamja e objektit.jpg' AS original_name, 'dardania-cover.jpg' AS stored_name, 2308689 AS size_bytes
      UNION ALL SELECT 'Puna në kantier 1.jpg', 'dardania-photo-1.jpg', 1666258
      UNION ALL SELECT 'Puna në kantier 2.jpg', 'dardania-photo-2.jpg', 1666258) fixture
JOIN projects p ON p.name = 'Ndërtimi i objektit banesor “Dardania”'
JOIN users u ON u.email = 'company@ndertoks.test'
WHERE NOT EXISTS (SELECT 1 FROM documents d WHERE d.project_id = p.id AND d.stored_name = fixture.stored_name);

INSERT INTO project_dashboard_metadata (project_id, description, status, cover_document_id)
SELECT p.id, 'Ndërtimi i një objekti banesor modern në Prishtinë.', 'ACTIVE', d.id
FROM projects p
LEFT JOIN documents d ON d.project_id = p.id AND d.stored_name = 'dardania-cover.jpg'
WHERE p.name = 'Ndërtimi i objektit banesor “Dardania”'
ON DUPLICATE KEY UPDATE description = VALUES(description), status = VALUES(status), cover_document_id = VALUES(cover_document_id);

INSERT INTO phases (project_id, name, sort_order, status, planned_start, planned_end)
SELECT p.id, fixture.name, fixture.sort_order, fixture.status, fixture.planned_start, fixture.planned_end
FROM (SELECT 'Planifikimi' AS name, 1 AS sort_order, 'APPROVED' AS status, '2026-01-05' AS planned_start, '2026-01-31' AS planned_end
      UNION ALL SELECT 'Themelet', 2, 'APPROVED', '2026-02-01', '2026-03-31'
      UNION ALL SELECT 'Konstruksioni', 3, 'IN_PROGRESS', '2026-04-01', '2026-12-31'
      UNION ALL SELECT 'Instalimet', 4, 'NOT_STARTED', '2027-01-01', '2027-02-28'
      UNION ALL SELECT 'Fasada', 5, 'NOT_STARTED', '2027-03-01', '2027-04-30'
      UNION ALL SELECT 'Përfundimi', 6, 'NOT_STARTED', '2027-05-01', '2027-06-30') fixture
JOIN projects p ON p.name = 'Ndërtimi i objektit banesor “Dardania”'
WHERE NOT EXISTS (SELECT 1 FROM phases ph WHERE ph.project_id = p.id AND ph.name = fixture.name);

INSERT INTO tasks (phase_id, title, description, deadline, status, type, assignee_id)
SELECT ph.id, fixture.title, fixture.description, fixture.deadline, fixture.status, fixture.type, u.id
FROM (SELECT 'Kontrollo armaturën në katin e dytë' AS title, 'Verifiko lidhjet dhe dimensionet e armaturës para betonimit.' AS description, '2026-12-20' AS deadline, 'IN_PROGRESS' AS status, 'NORMAL' AS type, 'Konstruksioni' AS phase_name, 'worker@ndertoks.test' AS email
      UNION ALL SELECT 'Përfundo kontrollin e kallëpeve', 'Kontrollo që kallëpet të jenë të fiksuara dhe të pastra.', '2026-12-22', 'TODO', 'NORMAL', 'Konstruksioni', 'worker@ndertoks.test'
      UNION ALL SELECT 'Aprovo planin e instalimeve', 'Kontrollo planin e instalimeve para nisjes së fazës.', '2027-01-15', 'TODO', 'NORMAL', 'Instalimet', 'worker@ndertoks.test') fixture
JOIN projects p ON p.name = 'Ndërtimi i objektit banesor “Dardania”'
JOIN phases ph ON ph.project_id = p.id AND ph.name = fixture.phase_name
JOIN users u ON u.email = fixture.email
WHERE NOT EXISTS (SELECT 1 FROM tasks t WHERE t.phase_id = ph.id AND t.title = fixture.title);

UPDATE tasks t
JOIN phases ph ON ph.id = t.phase_id
JOIN projects p ON p.id = ph.project_id AND p.name = 'Ndërtimi i objektit banesor “Dardania”'
JOIN users worker ON worker.email = 'worker@ndertoks.test'
SET t.assignee_id = worker.id
WHERE t.title = 'Aprovo planin e instalimeve' AND ph.name = 'Instalimet';

UPDATE tasks t
JOIN phases ph ON ph.id = t.phase_id
JOIN projects p ON p.id = ph.project_id AND p.name = 'Ndërtimi i objektit banesor “Dardania”'
JOIN project_members worker ON worker.project_id = p.id AND worker.user_id = t.assignee_id
SET t.company_member_id = worker.company_member_id
WHERE t.company_member_id IS NULL AND worker.role = 'WORKER' AND worker.status = 'ACTIVE';

INSERT INTO phase_budgets (phase_id, planned_amount_cents, status)
SELECT ph.id, fixture.amount_cents, CASE WHEN ph.status = 'APPROVED' THEN 'CLOSED' ELSE 'OPEN' END
FROM (SELECT 'Planifikimi' AS phase_name, 500000 AS amount_cents
      UNION ALL SELECT 'Themelet', 1500000
      UNION ALL SELECT 'Konstruksioni', 3000000
      UNION ALL SELECT 'Instalimet', 2000000
      UNION ALL SELECT 'Fasada', 1500000
      UNION ALL SELECT 'Përfundimi', 1500000) fixture
JOIN projects p ON p.name = 'Ndërtimi i objektit banesor “Dardania”'
JOIN phases ph ON ph.project_id = p.id AND ph.name = fixture.phase_name
WHERE NOT EXISTS (SELECT 1 FROM phase_budgets b WHERE b.phase_id = ph.id);

INSERT INTO expenses (phase_id, amount_cents, category, expense_date, description, status)
SELECT ph.id, fixture.amount_cents, fixture.category, fixture.expense_date, fixture.description, 'CONFIRMED'
FROM (SELECT 'Themelet' AS phase_name, 640000 AS amount_cents, 'Materiale' AS category, '2026-03-20' AS expense_date, 'Beton dhe material për themele' AS description
      UNION ALL SELECT 'Konstruksioni', 1500000, 'Materiale', '2026-08-15', 'Çelik për konstruksion'
      UNION ALL SELECT 'Konstruksioni', 4260000, 'Punë', '2026-12-10', 'Punime të konstruksionit') fixture
JOIN projects p ON p.name = 'Ndërtimi i objektit banesor “Dardania”'
JOIN phases ph ON ph.project_id = p.id AND ph.name = fixture.phase_name
WHERE NOT EXISTS (SELECT 1 FROM expenses e WHERE e.phase_id = ph.id AND e.description = fixture.description);

INSERT INTO task_photos (task_id, photo_id)
SELECT t.id, d.id FROM tasks t
JOIN phases ph ON ph.id = t.phase_id
JOIN projects p ON p.id = ph.project_id AND p.name = 'Ndërtimi i objektit banesor “Dardania”'
JOIN documents d ON d.project_id = p.id AND d.stored_name = 'dardania-photo-1.jpg'
WHERE t.title = 'Kontrollo armaturën në katin e dytë'
AND NOT EXISTS (SELECT 1 FROM task_photos tp WHERE tp.task_id = t.id AND tp.photo_id = d.id);

INSERT INTO progress_reports (phase_id, author_id, description, created_at)
SELECT ph.id, u.id, 'Kontrolli i konstruksionit për këtë javë u përfundua.', CONVERT_TZ('2026-12-17 09:42:00', @@session.time_zone, '+00:00')
FROM phases ph
JOIN projects p ON p.id = ph.project_id AND p.name = 'Ndërtimi i objektit banesor “Dardania”'
JOIN users u ON u.email = 'company@ndertoks.test'
WHERE ph.name = 'Konstruksioni'
AND NOT EXISTS (SELECT 1 FROM progress_reports pr WHERE pr.phase_id = ph.id AND pr.description = 'Kontrolli i konstruksionit për këtë javë u përfundua.');

INSERT INTO progress_report_photos (report_id, photo_id)
SELECT pr.id, d.id FROM progress_reports pr
JOIN phases ph ON ph.id = pr.phase_id
JOIN projects p ON p.id = ph.project_id AND p.name = 'Ndërtimi i objektit banesor “Dardania”'
JOIN documents d ON d.project_id = p.id AND d.stored_name = 'dardania-photo-2.jpg'
WHERE pr.description = 'Kontrolli i konstruksionit për këtë javë u përfundua.'
AND NOT EXISTS (SELECT 1 FROM progress_report_photos rp WHERE rp.report_id = pr.id AND rp.photo_id = d.id);

INSERT INTO notifications (user_id, project_id, phase_id, type, created_at)
SELECT u.id, p.id, ph.id, fixture.type, fixture.created_at
FROM (SELECT 'TASK_COMPLETED' AS type, '2026-12-17 09:42:00' AS created_at, 'Konstruksioni' AS phase_name
      UNION ALL SELECT 'PHASE_APPROVED', '2026-12-17 16:10:00', 'Themelet'
      UNION ALL SELECT 'TASK_ASSIGNED', '2026-12-18 08:30:00', 'Konstruksioni') fixture
JOIN projects p ON p.name = 'Ndërtimi i objektit banesor “Dardania”'
JOIN phases ph ON ph.project_id = p.id AND ph.name = fixture.phase_name
JOIN users u ON u.email = 'owner@ndertoks.test'
WHERE NOT EXISTS (SELECT 1 FROM notifications n WHERE n.user_id = u.id AND n.project_id = p.id AND n.type = fixture.type AND n.created_at = fixture.created_at);

INSERT INTO project_dashboard_progress_snapshots (project_id, snapshot_month, progress_percent)
SELECT p.id, '2026-11-01', 28 FROM projects p
WHERE p.name = 'Ndërtimi i objektit banesor “Dardania”'
AND NOT EXISTS (SELECT 1 FROM project_dashboard_progress_snapshots s WHERE s.project_id = p.id AND s.snapshot_month = '2026-11-01');
