INSERT INTO projects (name, address, municipality, start_date, planned_end_date)
SELECT 'Shtëpia Demo', 'Rruga e Ndërtimit 1', 'Prishtinë', '2026-01-01', '2027-12-31'
WHERE NOT EXISTS (SELECT 1 FROM projects WHERE name = 'Shtëpia Demo' AND address = 'Rruga e Ndërtimit 1');

INSERT INTO project_members (project_id, user_id, role, status)
SELECT p.id, u.id, fixture.role, 'ACTIVE'
FROM (SELECT 'owner@ndertoks.test' AS email, 'OWNER' AS role
      UNION ALL SELECT 'company@ndertoks.test', 'COMPANY'
      UNION ALL SELECT 'architect@ndertoks.test', 'ARCHITECT'
      UNION ALL SELECT 'worker@ndertoks.test', 'WORKER') fixture
JOIN users u ON u.email = fixture.email
JOIN projects p ON p.name = 'Shtëpia Demo' AND p.address = 'Rruga e Ndërtimit 1'
WHERE NOT EXISTS (SELECT 1 FROM project_members pm WHERE pm.project_id = p.id AND pm.user_id = u.id);

UPDATE project_members worker
INNER JOIN (
    SELECT project_id, MIN(id) AS company_member_id FROM project_members
    WHERE role = 'COMPANY' AND status = 'ACTIVE' GROUP BY project_id HAVING COUNT(*) = 1
) company ON company.project_id = worker.project_id
SET worker.company_member_id = company.company_member_id
WHERE worker.role = 'WORKER' AND worker.status = 'ACTIVE' AND worker.company_member_id IS NULL;

INSERT INTO phases (project_id, name, sort_order, status, planned_start, planned_end)
SELECT p.id, fixture.name, fixture.sort_order, 'IN_PROGRESS', fixture.planned_start, fixture.planned_end
FROM (SELECT 'Themelet' AS name, 1 AS sort_order, '2026-01-15' AS planned_start, '2026-03-31' AS planned_end
      UNION ALL SELECT 'Muret', 2, '2026-04-01', '2026-08-31'
      UNION ALL SELECT 'Çatia', 3, '2026-09-01', '2026-12-31'
      UNION ALL SELECT 'Përfundimi', 4, '2027-01-01', '2027-06-30') fixture
JOIN projects p ON p.name = 'Shtëpia Demo' AND p.address = 'Rruga e Ndërtimit 1'
WHERE NOT EXISTS (SELECT 1 FROM phases ph WHERE ph.project_id = p.id AND ph.name = fixture.name);

INSERT INTO documents (project_id, uploaded_by, original_name, stored_name, mime_type, category, size_bytes)
SELECT p.id, u.id, fixture.original_name, fixture.stored_name, fixture.mime_type, fixture.category, fixture.size_bytes
FROM (SELECT 'demo-invoice.pdf' AS original_name, 'demo-invoice.pdf' AS stored_name, 'application/pdf' AS mime_type, 'INVOICE' AS category, 15 AS size_bytes
      UNION ALL SELECT 'foundation-photo.jpg', 'demo-photo-1.jpg', 'image/jpeg', 'PHOTO', 2308689
      UNION ALL SELECT 'wall-photo.jpg', 'demo-photo-2.jpg', 'image/jpeg', 'PHOTO', 1666258) fixture
JOIN projects p ON p.name = 'Shtëpia Demo' AND p.address = 'Rruga e Ndërtimit 1'
JOIN users u ON u.email = 'company@ndertoks.test'
WHERE NOT EXISTS (SELECT 1 FROM documents d WHERE d.project_id = p.id AND d.stored_name = fixture.stored_name);

INSERT INTO tasks (phase_id, title, description, deadline, status, type, assignee_id)
SELECT ph.id, fixture.title, fixture.description, fixture.deadline, fixture.status, 'NORMAL', worker.id
FROM (SELECT 'Pour the foundation' AS title, 'Prepare and pour the concrete foundation.' AS description, '2026-03-15' AS deadline, 'DONE' AS status, 'Themelet' AS phase_name
      UNION ALL SELECT 'Finish exterior walls', 'Complete masonry and inspect the exterior walls.', '2026-08-20', 'IN_PROGRESS', 'Muret') fixture
JOIN phases ph ON ph.name = fixture.phase_name
JOIN projects p ON p.id = ph.project_id AND p.name = 'Shtëpia Demo'
JOIN users worker ON worker.email = 'worker@ndertoks.test'
WHERE NOT EXISTS (SELECT 1 FROM tasks t WHERE t.phase_id = ph.id AND t.title = fixture.title);

UPDATE tasks t
JOIN phases ph ON ph.id = t.phase_id
JOIN projects p ON p.id = ph.project_id AND p.name = 'Shtëpia Demo'
JOIN project_members worker ON worker.project_id = p.id AND worker.user_id = t.assignee_id
SET t.company_member_id = worker.company_member_id
WHERE t.company_member_id IS NULL AND worker.role = 'WORKER' AND worker.status = 'ACTIVE';

INSERT INTO task_photos (task_id, photo_id)
SELECT t.id, d.id FROM tasks t
JOIN phases ph ON ph.id = t.phase_id JOIN projects p ON p.id = ph.project_id AND p.name = 'Shtëpia Demo'
JOIN documents d ON d.project_id = p.id AND d.stored_name = CASE t.title WHEN 'Pour the foundation' THEN 'demo-photo-1.jpg' ELSE 'demo-photo-2.jpg' END
WHERE t.title IN ('Pour the foundation', 'Finish exterior walls')
AND NOT EXISTS (SELECT 1 FROM task_photos tp WHERE tp.task_id = t.id AND tp.photo_id = d.id);

INSERT INTO progress_reports (phase_id, author_id, description, created_at)
SELECT ph.id, u.id, 'Demo update: the site work is progressing as planned.', CURRENT_TIMESTAMP
FROM phases ph JOIN projects p ON p.id = ph.project_id AND p.name = 'Shtëpia Demo'
JOIN users u ON u.email = 'company@ndertoks.test'
WHERE ph.name = 'Themelet' AND NOT EXISTS (SELECT 1 FROM progress_reports pr WHERE pr.phase_id = ph.id AND pr.description LIKE 'Demo update:%');

INSERT INTO progress_report_photos (report_id, photo_id)
SELECT pr.id, d.id FROM progress_reports pr JOIN phases ph ON ph.id = pr.phase_id
JOIN projects p ON p.id = ph.project_id AND p.name = 'Shtëpia Demo'
JOIN documents d ON d.project_id = p.id AND d.stored_name = 'demo-photo-1.jpg'
WHERE pr.description LIKE 'Demo update:%'
AND NOT EXISTS (SELECT 1 FROM progress_report_photos rp WHERE rp.report_id = pr.id AND rp.photo_id = d.id);
