import "dotenv/config";
import bcrypt from "bcryptjs";
import mysql from "mysql2/promise";
import { copyFile, mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const backendDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const seedDirectory = path.resolve(backendDirectory, "../database/seed");
const uploadDirectory = path.resolve(backendDirectory, "uploads");
const photoDirectory = path.resolve(backendDirectory, "../frontend/public/photos");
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
  await mkdir(uploadDirectory, { recursive: true });
  await copyFile(path.join(photoDirectory, "pexels-felix-haumann-1938529-10143241.jpg"), path.join(uploadDirectory, "demo-photo-1.jpg"));
  await copyFile(path.join(photoDirectory, "pexels-matreding-7108779.jpg"), path.join(uploadDirectory, "demo-photo-2.jpg"));
  await copyFile(path.join(photoDirectory, "pexels-njeromin-12314551.jpg"), path.join(uploadDirectory, "dardania-cover.jpg"));
  await copyFile(path.join(photoDirectory, "pexels-matreding-7108784.jpg"), path.join(uploadDirectory, "dardania-photo-1.jpg"));
  await copyFile(path.join(photoDirectory, "pexels-matreding-7108779.jpg"), path.join(uploadDirectory, "dardania-photo-2.jpg"));
  const invoicePath = path.join(uploadDirectory, "demo-invoice.pdf");
  const invoicePdf = createDemoInvoicePdf();
  await writeFile(invoicePath, invoicePdf);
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

  const invoiceStats = await stat(invoicePath);
  await connection.execute(
    `UPDATE documents SET size_bytes = ?
     WHERE stored_name = 'demo-invoice.pdf' AND category = 'INVOICE'
       AND project_id IN (SELECT id FROM projects WHERE name = 'Shtëpia Demo')`,
    [invoiceStats.size],
  );

  console.log(`Seeded demo users (or kept existing accounts) and ran ${seedFiles.length} seed file(s).`);
  console.log(`Demo login password: ${password}`);
} finally {
  await connection.end();
}

function createDemoInvoicePdf() {
  const content = "BT /F1 20 Tf 50 780 Td (NdertoKS Demo Invoice) Tj /F1 12 Tf 0 -34 Td (Project: Demo house) Tj 0 -24 Td (Invoice: INV-2026-001) Tj 0 -24 Td (Materials and construction services) Tj ET";
  const stream = `<< /Length ${Buffer.byteLength(content, "ascii")} >>\nstream\n${content}\nendstream`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    stream,
  ];
  const chunks = [Buffer.from("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n", "binary")];
  const offsets = [];
  let offset = chunks[0].length;
  for (let index = 0; index < objects.length; index += 1) {
    offsets.push(offset);
    const chunk = Buffer.from(`${index + 1} 0 obj\n${objects[index]}\nendobj\n`, "ascii");
    chunks.push(chunk);
    offset += chunk.length;
  }
  const xrefOffset = offset;
  const xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((value) => `${String(value).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  chunks.push(Buffer.from(xref, "ascii"));
  return Buffer.concat(chunks);
}
