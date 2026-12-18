CREATE TABLE project_dashboard_metadata (
    project_id INT PRIMARY KEY,
    description TEXT NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
    cover_document_id INT NULL,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    KEY idx_project_dashboard_status (status),
    CONSTRAINT fk_project_dashboard_metadata_project FOREIGN KEY (project_id) REFERENCES projects(id),
    CONSTRAINT fk_project_dashboard_cover_document FOREIGN KEY (cover_document_id) REFERENCES documents(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE user_project_dashboard_preferences (
    user_id INT PRIMARY KEY,
    selected_project_id INT NULL,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    KEY idx_dashboard_preferences_project (selected_project_id),
    CONSTRAINT fk_dashboard_preferences_user FOREIGN KEY (user_id) REFERENCES users(id),
    CONSTRAINT fk_dashboard_preferences_project FOREIGN KEY (selected_project_id) REFERENCES projects(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE user_project_dashboard_recents (
    user_id INT NOT NULL,
    project_id INT NOT NULL,
    last_opened_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, project_id),
    KEY idx_dashboard_recents_project (project_id, last_opened_at),
    CONSTRAINT fk_dashboard_recents_user FOREIGN KEY (user_id) REFERENCES users(id),
    CONSTRAINT fk_dashboard_recents_project FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
