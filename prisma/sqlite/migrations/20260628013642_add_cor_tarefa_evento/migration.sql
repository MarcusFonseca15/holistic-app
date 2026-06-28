/*
  Warnings:

  - You are about to drop the `Compromisso` table. If the table is not empty, all the data it contains will be lost.

*/
-- AlterTable
ALTER TABLE "Evento" ADD COLUMN "cor" TEXT;

-- AlterTable
ALTER TABLE "Tarefa" ADD COLUMN "cor" TEXT;

-- DropTable
PRAGMA foreign_keys=off;
DROP TABLE "Compromisso";
PRAGMA foreign_keys=on;
