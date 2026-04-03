-- AlterTable
ALTER TABLE "Evento" ADD COLUMN     "duracaoEstimadaEmMin" INTEGER,
ADD COLUMN     "frequencia" "Frequencia" DEFAULT 'NENHUMA',
ADD COLUMN     "regraRecorrencia" JSONB;
