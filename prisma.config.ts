import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  // Folder: Prisma reads every *.prisma file in it (one file per model).
  schema: "prisma/schema",
  migrations: {
    path: "prisma/migrations"
  },
  datasource: {
    // process.env (not Prisma's env()) so `prisma generate` works without a database URL;
    // migrate commands still need DATABASE_URL set.
    url: process.env.DATABASE_URL
  }
});
