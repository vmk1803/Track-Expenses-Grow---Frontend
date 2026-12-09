import "server-only";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "@/generated/prisma/client";

const databaseUrl = process.env.DATABASE_URL;

// `next build` loads route modules to collect page data but runs no queries,
// so only require the URL when the app actually runs.
const isBuildPhase = process.env.NEXT_PHASE === "phase-production-build";

if (!databaseUrl && !isBuildPhase) {
  throw new Error("DATABASE_URL is not set. Add your Postgres connection string to .env.");
}

function createPrismaClient() {
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString: databaseUrl }),
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"]
  });
}

type AppPrismaClient = ReturnType<typeof createPrismaClient>;

// `next dev` re-evaluates modules on every hot reload. Keeping the client on
// globalThis reuses one connection pool instead of opening a new one per reload.
const globalForPrisma = globalThis as unknown as { prisma?: AppPrismaClient };

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
