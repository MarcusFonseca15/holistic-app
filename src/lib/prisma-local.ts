/**
 * Cliente Prisma para o banco LOCAL (SQLite).
 * Usado apenas em contextos desktop/mobile offline-first.
 * Nunca importar este arquivo em código que roda no servidor Neon.
 */
import { PrismaClient as PrismaClientLocal } from "@/generated/prisma-local";

const globalForPrismaLocal = globalThis as unknown as {
  prismaLocal: PrismaClientLocal | undefined;
};

export const prismaLocal =
  globalForPrismaLocal.prismaLocal ??
  new PrismaClientLocal({
    log:
      process.env.NODE_ENV === "development" ? ["query", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrismaLocal.prismaLocal = prismaLocal;
}
