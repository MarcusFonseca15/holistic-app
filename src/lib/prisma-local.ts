/**
 * Cliente Prisma para o banco LOCAL (SQLite).
 * Usado apenas em contextos desktop/mobile offline-first.
 * Nunca importar este arquivo em código que roda no servidor Neon.
 */
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import path from "path";

import { PrismaClient } from "@/generated/prisma-local";

const dbPath = path.join(process.cwd(), "prisma/sqlite/holistik-local.db");

const adapter = new PrismaBetterSqlite3({ url: dbPath });

const globalForPrismaLocal = globalThis as unknown as {
  prismaLocal: PrismaClient | undefined;
};

export const prismaLocal =
  globalForPrismaLocal.prismaLocal ?? new PrismaClient({ adapter });

if (process.env.NODE_ENV !== "production") {
  globalForPrismaLocal.prismaLocal = prismaLocal;
}
