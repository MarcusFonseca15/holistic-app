-- CreateEnum
CREATE TYPE "DiaSemana" AS ENUM ('DOMINGO', 'SEGUNDA', 'TERCA', 'QUARTA', 'QUINTA', 'SEXTA', 'SABADO');

-- AlterTable
ALTER TABLE "Evento" ADD COLUMN     "diaSemana" "DiaSemana";

-- AlterTable
ALTER TABLE "Tarefa" ADD COLUMN     "diaSemana" "DiaSemana";
