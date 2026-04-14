/*
  Warnings:

  - Made the column `dataInicio` on table `Evento` required. This step will fail if there are existing NULL values in that column.
  - Made the column `dataFim` on table `Evento` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "Evento" ALTER COLUMN "dataInicio" SET NOT NULL,
ALTER COLUMN "dataFim" SET NOT NULL;
