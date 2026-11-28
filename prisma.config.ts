import "dotenv/config";
import { defineConfig } from "prisma/config";

// Migrations should use Neon's direct (non-pooler) connection; the app uses DATABASE_URL at runtime.
const migrationUrl = process.env.DIRECT_URL || process.env.DATABASE_URL;

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  ...(migrationUrl ? { datasource: { url: migrationUrl } } : {}),
});
