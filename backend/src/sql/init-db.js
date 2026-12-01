import bcrypt from "bcryptjs";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mysql from "mysql2/promise";
import dotenv from "dotenv";
import { defaultThemes } from "../defaultThemes.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const schema = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8");

const musicRows = [
  ["No Music", "Silent", "none"],
  ["Soft Piano", "Original", "piano"],
  ["Romantic", "Original", "romantic"],
  ["Acoustic", "Original", "acoustic"],
  ["Instrumental", "Original", "instrumental"],
];

async function main() {
  const ssl =
    process.env.DB_SSL === "true"
      ? {
          ca: fs.readFileSync(
            path.resolve(__dirname, "../../", process.env.DB_SSL_CA || "certs/ca.pem"),
            "utf8"
          ),
        }
      : undefined;
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    multipleStatements: true,
    database: process.env.DB_NAME,
    charset: "UTF8MB4_UNICODE_CI",
    ssl,
  });

  await connection.query(schema);

  async function addColumn(sql) {
    try {
      await connection.query(sql);
    } catch (err) {
      if (!/Duplicate column|already exists/i.test(err.message)) throw err;
    }
  }

  await addColumn("ALTER TABLE love_pages ADD COLUMN occasion VARCHAR(120) NULL");
  await addColumn("ALTER TABLE love_pages ADD COLUMN special_date DATE NULL");
  await addColumn("ALTER TABLE love_pages ADD COLUMN audio_url TEXT NULL");
  await addColumn("ALTER TABLE love_pages ADD COLUMN is_unlocked TINYINT(1) DEFAULT 0");
  await addColumn("ALTER TABLE page_views ADD COLUMN location VARCHAR(150) NULL DEFAULT 'Local Dev / Internal'");
  try {
    await connection.query(
      "ALTER TABLE love_photos MODIFY type ENUM('creator','partner','memory','couple') NOT NULL"
    );
  } catch {
    /* already migrated */
  }

  const email = (process.env.ADMIN_EMAIL || "admin@lovedoes.local").toLowerCase();
  const password = process.env.ADMIN_PASSWORD || "LoveAdmin@123";
  const hash = await bcrypt.hash(password, 12);
  await connection.query(
    `INSERT INTO admins (email, password_hash, status)
     VALUES (?, ?, 'active')
     ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash), status = 'active'`,
    [email, hash]
  );

  for (const theme of defaultThemes) {
    await connection.query(
      `INSERT INTO themes (name, slug, config, status)
       VALUES (?, ?, ?, 'active')
       ON DUPLICATE KEY UPDATE name = VALUES(name), config = VALUES(config), status = 'active'`,
      [theme.name, theme.slug, JSON.stringify(theme.config)]
    );
  }

  const [existingMusic] = await connection.query("SELECT COUNT(*) AS c FROM music");
  if (!existingMusic[0].c) {
    for (const [title, artist, tone] of musicRows) {
      await connection.query(
        "INSERT INTO music (title, artist, tone, status) VALUES (?, ?, ?, 'active')",
        [title, artist, tone]
      );
    }
  }

  await connection.query(`
    CREATE TABLE IF NOT EXISTS payment_settings (
      setting_key VARCHAR(100) PRIMARY KEY,
      setting_value TEXT NOT NULL,
      updated_at TIMESTAMP NULL
    )
  `);

  await connection.query(
    `INSERT IGNORE INTO payment_settings (setting_key, setting_value)
     VALUES ('upi_id', 'lovedoes@ybl'), ('qr_code_url', '')`
  );

  await connection.end();
  console.log("Database is ready.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
