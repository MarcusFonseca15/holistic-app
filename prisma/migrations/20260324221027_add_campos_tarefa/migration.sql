/*
  Warnings:

  - You are about to drop the column `criadoEm` on the `Tarefa` table. All the data in the column will be lost.
  - Made the column `titulo` on table `Tarefa` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterEnum
ALTER TYPE "Frequencia" ADD VALUE 'NENHUMA';

-- AlterEnum
ALTER TYPE "Prioridade" ADD VALUE 'NORMAL';

-- AlterTable
ALTER TABLE "Tarefa" DROP COLUMN "criadoEm",
ADD COLUMN     "criadaEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ALTER COLUMN "titulo" SET NOT NULL,
ALTER COLUMN "prioridade" SET DEFAULT 'NORMAL',
ALTER COLUMN "ajusteAutomatico" SET DEFAULT false;
