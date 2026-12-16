-- Moduli C (Detyrat & Afatet): detyrat, fotot dëshmuese dhe mbyllja e fazës.

CREATE TABLE tasks (
    id INT AUTO_INCREMENT PRIMARY KEY,
    phase_id INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    deadline DATE NOT NULL,
    status VARCHAR(30) NOT NULL,
    type VARCHAR(30) NOT NULL,
    assignee_id INT NULL,
    correction_comment TEXT NULL,
    CONSTRAINT fk_tasks_phase FOREIGN KEY (phase_id) REFERENCES phases (id),
    CONSTRAINT fk_tasks_assignee FOREIGN KEY (assignee_id) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE task_photos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    task_id INT NOT NULL,
    photo_id INT NOT NULL,
    CONSTRAINT uq_task_photos_task_photo UNIQUE (task_id, photo_id),
    CONSTRAINT fk_task_photos_task FOREIGN KEY (task_id) REFERENCES tasks (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE task_phase_closures (
    id INT AUTO_INCREMENT PRIMARY KEY,
    phase_id INT NOT NULL,
    CONSTRAINT uq_task_phase_closures_phase UNIQUE (phase_id),
    CONSTRAINT fk_task_phase_closures_phase FOREIGN KEY (phase_id) REFERENCES phases (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
