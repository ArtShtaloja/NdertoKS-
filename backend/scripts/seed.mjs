import "dotenv/config";
import bcrypt from "bcryptjs";
import mysql from "mysql2/promise";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const backendDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const seedDirectory = path.resolve(backendDirectory, "../database/seed");
const password = process.env.DEMO_USER_PASSWORD ?? "BuildDemo2026!";
const demoUsers = [
  { name: "Arta Owner", email: "owner@ndertoks.test" },
  { name: "Blerim Company", email: "company@ndertoks.test" },
  { name: "Drita Architect", email: "architect@ndertoks.test" },
  { name: "Luan Worker", email: "worker@ndertoks.test" },
];

if (password.length < 8) throw new Error("DEMO_USER_PASSWORD must contain at least 8 characters.");

const connection = await mysql.createConnection({
  host: process.env.DB_HOST ?? "127.0.0.1",
  port: Number(process.env.DB_PORT ?? 3306),
  user: process.env.DB_USER ?? "root",
  password: process.env.DB_PASSWORD ?? "",
  database: process.env.DB_NAME ?? "ndertoks",
  multipleStatements: true,
});

try {
  const passwordHash = await bcrypt.hash(password, 12);
  for (const user of demoUsers) {
    await connection.execute(
      "INSERT IGNORE INTO users (name, email, phone, password_hash) VALUES (?, ?, NULL, ?)",
      [user.name, user.email, passwordHash],
    );
  }

  const seedFiles = (await readdir(seedDirectory, { withFileTypes: true }))
    .filter((file) => file.isFile() && file.name.endsWith(".sql"))
    .map((file) => file.name)
    .sort();
  for (const filename of seedFiles) {
    const sql = await readFile(path.join(seedDirectory, filename), "utf8");
    if (sql.trim()) await connection.query(sql);
  }

  console.log(`Seeded demo users (or kept existing accounts) and ran ${seedFiles.length} seed file(s).`);
  console.log(`Demo login password: ${password}`);
} finally {
  await connection.end();
}
