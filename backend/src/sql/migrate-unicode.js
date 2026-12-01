import { pool, query } from "../config/db.js";

const tables = [
  "admins",
  "users",
  "themes",
  "music",
  "love_pages",
  "love_photos",
  "memories",
  "page_views",
  "contact_messages",
  "payment_verifications",
  "payment_settings",
];

async function main() {
  try {
    for (const table of tables) {
      const columns = await query(
        `SELECT CHARACTER_SET_NAME
         FROM information_schema.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?`,
        [table]
      );
      if (!columns.length) {
        throw new Error(`Table "${table}" was not found. Run "npm run db:init" first.`);
      }

      if (columns.some((column) => column.CHARACTER_SET_NAME && column.CHARACTER_SET_NAME.toLowerCase() !== "utf8mb4")) {
        await query(
          `ALTER TABLE \`${table}\` CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
        );
        console.log(`Migrated ${table} to utf8mb4.`);
      }
    }

    console.log("Unicode database migration complete.");
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
