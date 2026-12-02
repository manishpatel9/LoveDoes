import bcrypt from "bcryptjs";
import { pool } from "../config/db.js";

async function main() {
  const email = String(process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || "";

  if (!email || !password) {
    throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD before syncing the admin account.");
  }
  if (password === "LoveAdmin@123" || password.length < 12) {
    throw new Error("Set a unique ADMIN_PASSWORD with at least 12 characters before syncing.");
  }

  const passwordHash = await bcrypt.hash(password, 12);
  await pool.query(
    `INSERT INTO admins (email, password_hash, status)
     VALUES (?, ?, 'active')
     ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash), status = 'active'`,
    [email, passwordHash]
  );
  console.log("Admin account synchronized and active.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
