CREATE TABLE project_dashboard_progress_snapshots (
    project_id INT NOT NULL,
    snapshot_month DATE NOT NULL,
    progress_percent INT NOT NULL,
    captured_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (project_id, snapshot_month),
    CONSTRAINT chk_dashboard_progress_range CHECK (progress_percent BETWEEN 0 AND 100),
    CONSTRAINT fk_dashboard_progress_project FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
