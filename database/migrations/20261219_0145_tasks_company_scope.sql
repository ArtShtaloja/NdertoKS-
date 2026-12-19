ALTER TABLE tasks
    ADD COLUMN company_member_id INT NULL AFTER assignee_id,
    ADD KEY idx_tasks_company (company_member_id),
    ADD CONSTRAINT fk_tasks_company
        FOREIGN KEY (company_member_id) REFERENCES project_members(id);

UPDATE tasks t
INNER JOIN phases ph ON ph.id = t.phase_id
INNER JOIN project_members worker
    ON worker.project_id = ph.project_id
   AND worker.user_id = t.assignee_id
   AND worker.role = 'WORKER'
   AND worker.status = 'ACTIVE'
SET t.company_member_id = worker.company_member_id
WHERE t.company_member_id IS NULL AND t.assignee_id IS NOT NULL;
