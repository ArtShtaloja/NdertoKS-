-- Module A (phases): phases, progress reports with their photos, and the owner's decisions.
-- Needs `users` (shared) and `projects` (D) first.
-- Times are stored in UTC (UTC_TIMESTAMP()). Planned dates are plain dates.

CREATE TABLE phases (
    id INT AUTO_INCREMENT PRIMARY KEY,
    project_id INT NOT NULL,
    name VARCHAR(120) NOT NULL,
    sort_order INT NOT NULL,
    status VARCHAR(30) NOT NULL,
    planned_start DATE NOT NULL,
    planned_end DATE NOT NULL,
    CONSTRAINT fk_phases_project FOREIGN KEY (project_id) REFERENCES projects (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE progress_reports (
    id INT AUTO_INCREMENT PRIMARY KEY,
    phase_id INT NOT NULL,
    author_id INT NOT NULL,
    description TEXT NOT NULL,
    created_at DATETIME NOT NULL,
    CONSTRAINT fk_progress_reports_phase FOREIGN KEY (phase_id) REFERENCES phases (id),
    CONSTRAINT fk_progress_reports_author FOREIGN KEY (author_id) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- photo_id has no foreign key yet: the photo table is not decided (DDD §2.1, open point 3).
CREATE TABLE progress_report_photos (
    report_id INT NOT NULL,
    photo_id INT NOT NULL,
    PRIMARY KEY (report_id, photo_id),
    CONSTRAINT fk_progress_report_photos_report FOREIGN KEY (report_id) REFERENCES progress_reports (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Decisions are never updated or deleted (DDD §1.2, P).
CREATE TABLE phase_reviews (
    id INT AUTO_INCREMENT PRIMARY KEY,
    phase_id INT NOT NULL,
    decision VARCHAR(30) NOT NULL,
    comment TEXT NOT NULL,
    decided_by INT NOT NULL,
    decided_at DATETIME NOT NULL,
    CONSTRAINT fk_phase_reviews_phase FOREIGN KEY (phase_id) REFERENCES phases (id),
    CONSTRAINT fk_phase_reviews_decided_by FOREIGN KEY (decided_by) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
