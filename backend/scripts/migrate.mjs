import dotenv from "dotenv";
import mysql from "mysql2/promise";
import { readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const backendDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const migrationsDirectory = path.resolve(backendDirectory, "../database/migrations");

dotenv.config({ path: path.join(backendDirectory, ".env") });

const connection = await mysql.createConnection({
  host: process.env.DB_HOST ?? "127.0.0.1",
  port: Number(process.env.DB_PORT ?? 3306),
  user: process.env.DB_USER ?? "root",
  password: process.env.DB_PASSWORD ?? "",
  database: process.env.DB_NAME ?? "ndertoks",
  multipleStatements: true,
});

try {
  await connection.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      filename VARCHAR(255) NOT NULL PRIMARY KEY,
      applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  const files = await readdir(migrationsDirectory, { withFileTypes: true });
  const migrationFiles = files
    .filter((file) => file.isFile() && file.name.endsWith(".sql"))
    .map((file) => file.name)
    .sort();

  const [appliedRows] = await connection.query(
    "SELECT filename FROM schema_migrations",
  );
  const appliedMigrations = new Set(appliedRows.map((row) => row.filename));
  let appliedCount = 0;

  for (const filename of migrationFiles) {
    if (appliedMigrations.has(filename)) {
      continue;
    }

    const sql = await readFile(path.join(migrationsDirectory, filename), "utf8");
    if (!sql.trim()) {
      throw new Error(`Migration ${filename} is empty`);
    }

    console.log(`Applying ${filename}`);
    await connection.query(sql);
    await connection.execute(
      "INSERT INTO schema_migrations (filename) VALUES (?)",
      [filename],
    );
    appliedCount += 1;
  }

  console.log(
    appliedCount === 0
      ? "Database is up to date."
      : `Applied ${appliedCount} migration${appliedCount === 1 ? "" : "s"}.`,
  );
} catch (error) {
  console.error("Migration failed:", error.message);
  process.exitCode = 1;
} finally {
  await connection.end();
}
