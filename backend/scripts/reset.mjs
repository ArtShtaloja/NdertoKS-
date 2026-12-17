import "dotenv/config";
import mysql from "mysql2/promise";
import { spawnSync } from "node:child_process";

const configuredDatabase = process.env.DB_NAME ?? "ndertoks";
const confirmation = process.argv[2] === "--confirm" ? process.argv[3] : undefined;
if (!confirmation || confirmation !== configuredDatabase) {
  console.error(`Refusing to reset database. Re-run with: npm run db:reset -- --confirm ${configuredDatabase}`);
  process.exit(1);
}

const connection = await mysql.createConnection({
  host: process.env.DB_HOST ?? "127.0.0.1", port: Number(process.env.DB_PORT ?? 3306),
  user: process.env.DB_USER ?? "root", password: process.env.DB_PASSWORD ?? "", database: configuredDatabase,
});
try {
  await connection.query("SET FOREIGN_KEY_CHECKS = 0");
  const [tables] = await connection.query("SHOW TABLES");
  for (const row of tables) {
    const tableName = Object.values(row)[0];
    await connection.query(`DROP TABLE IF EXISTS \`${String(tableName).replaceAll("`", "``")}\``);
  }
  await connection.query("SET FOREIGN_KEY_CHECKS = 1");
} finally {
  await connection.end();
}

for (const script of ["migrate.mjs", "seed.mjs"]) {
  const result = spawnSync(process.execPath, [`scripts/${script}`], { stdio: "inherit", env: process.env });
  if (result.status !== 0) process.exit(result.status ?? 1);
}
