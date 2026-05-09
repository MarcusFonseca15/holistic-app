import { prisma } from "@/lib/prisma";

/**
 * Busca tarefas com essas condições:
 * - Não concluídas
 * - Prioridade não NORMAL (peso > 0)
 * - ajusteAutomatico = true
 * - inicioPrevisto anterior ao início do dia atual (estão no passado)
 */
export async function buscarTarefasParaAjuste(
  usuarioId: string,
  inicioDoDiaAtualUtc: Date,
) {
  return prisma.tarefa.findMany({
    where: {
      usuarioId,
      estaConcluida: false,
      ajusteAutomatico: true,
      prioridade: { in: ["BAIXA", "MEDIA", "ALTA"] },
      inicioPrevisto: { lt: inicioDoDiaAtualUtc },
    },
    include: { subtarefas: { orderBy: { ordem: "asc" } } },
    orderBy: [{ fimPrevisto: "asc" }, { prioridade: "desc" }],
  });
}

export async function buscarTarefasDoDia(
  usuarioId: string,
  startUtc: Date,
  endUtc: Date,
) {
  return prisma.tarefa.findMany({
    where: {
      usuarioId,
      estaConcluida: false,
      prioridade: { in: ["BAIXA", "MEDIA", "ALTA"] },
      inicioPrevisto: { lte: endUtc },
      fimPrevisto: { gte: startUtc },
    },
    select: {
      id: true,
      prioridade: true,
      inicioPrevisto: true,
      fimPrevisto: true,
      duracaoEstimadaEmMin: true,
    },
  });
}

export async function buscarEventosDoDia(
  usuarioId: string,
  startUtc: Date,
  endUtc: Date,
) {
  return prisma.evento.findMany({
    where: {
      usuarioId,
      dataInicio: { lte: endUtc },
      dataFim: { gte: startUtc },
    },
    select: { id: true, dataInicio: true, dataFim: true },
  });
}
//atualizar data inicio e fim
export async function realocarTarefa(
  id: string,
  usuarioId: string,
  novoInicio: Date,
  novoFim: Date,
) {
  return prisma.tarefa.update({
    where: { id, usuarioId },
    data: { inicioPrevisto: novoInicio, fimPrevisto: novoFim },
  });
}

/*Carga máxima diária: 100 (FIXO POR ENQUANTO)
 * substituir quando existir model de configuração do usuário
 */
export async function buscarCargaMaxima(_usuarioId: string): Promise<number> {
  return 100;
}
