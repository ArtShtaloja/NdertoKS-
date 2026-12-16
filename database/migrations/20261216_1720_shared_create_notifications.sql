CREATE TABLE notifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    project_id INT NOT NULL,
    phase_id INT NULL,
    expense_id INT NULL,
    type VARCHAR(40) NOT NULL,
    percent INT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    read_at DATETIME NULL,
    KEY idx_notifications_user_read_created (user_id, read_at, created_at),
    CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES users (id),
    CONSTRAINT fk_notifications_project FOREIGN KEY (project_id) REFERENCES projects (id),
    CONSTRAINT fk_notifications_phase FOREIGN KEY (phase_id) REFERENCES phases (id),
    CONSTRAINT fk_notifications_expense FOREIGN KEY (expense_id) REFERENCES expenses (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
