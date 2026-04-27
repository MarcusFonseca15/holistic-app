/*
  Warnings:

  - The values [DIARIA] on the enum `Frequencia` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "Frequencia_new" AS ENUM ('NENHUMA', 'SEMANAL', 'MENSAL', 'ANUAL');
ALTER TABLE "public"."Evento" ALTER COLUMN "frequencia" DROP DEFAULT;
ALTER TABLE "Tarefa" ALTER COLUMN "frequencia" TYPE "Frequencia_new" USING ("frequencia"::text::"Frequencia_new");
ALTER TABLE "Evento" ALTER COLUMN "frequencia" TYPE "Frequencia_new" USING ("frequencia"::text::"Frequencia_new");
ALTER TYPE "Frequencia" RENAME TO "Frequencia_old";
ALTER TYPE "Frequencia_new" RENAME TO "Frequencia";
DROP TYPE "public"."Frequencia_old";
ALTER TABLE "Evento" ALTER COLUMN "frequencia" SET DEFAULT 'NENHUMA';
COMMIT;
