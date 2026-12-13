import mysql from "mysql2/promise";

export class Database {
  private static pool: mysql.Pool | undefined;

  public static getPool(): mysql.Pool {
    if (!Database.pool) {
      Database.pool = mysql.createPool({
        host: process.env.DB_HOST ?? "127.0.0.1",
        port: Number(process.env.DB_PORT ?? 3306),
        user: process.env.DB_USER ?? "root",
        password: process.env.DB_PASSWORD ?? "",
        database: process.env.DB_NAME ?? "ndertoks",
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0,
      });
    }
    return Database.pool;
  }
}
