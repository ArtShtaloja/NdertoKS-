ALTER TABLE project_members
    ADD COLUMN company_member_id INT NULL AFTER status,
    ADD KEY idx_project_members_company (company_member_id),
    ADD CONSTRAINT fk_project_members_company
        FOREIGN KEY (company_member_id) REFERENCES project_members(id);

ALTER TABLE project_invitations
    ADD COLUMN company_member_id INT NULL AFTER role,
    ADD KEY idx_project_invitations_company (company_member_id),
    ADD CONSTRAINT fk_project_invitations_company
        FOREIGN KEY (company_member_id) REFERENCES project_members(id);

UPDATE project_members worker
INNER JOIN (
    SELECT project_id, MIN(id) AS company_member_id
    FROM project_members
    WHERE role = 'COMPANY' AND status = 'ACTIVE'
    GROUP BY project_id
    HAVING COUNT(*) = 1
) company ON company.project_id = worker.project_id
SET worker.company_member_id = company.company_member_id
WHERE worker.role = 'WORKER' AND worker.status = 'ACTIVE';
