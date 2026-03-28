import { prisma } from "@/lib/prisma";

import { CriarTarefaDTO } from "./tarefas.dto";

export async function buscarTodasTarefas(usuarioId: string) {
  return prisma.tarefa.findMany({ where: { usuarioId } });
}

export async function buscarTarefaPorId(id: string, usuarioId: string) {
  return prisma.tarefa.findUnique({ where: { id, usuarioId } });
}

export async function criarTarefa(dados: CriarTarefaDTO, usuarioId: string) {
  return prisma.tarefa.create({
    data: {
      titulo: dados.titulo,
      descricao: dados.descricao ?? null,
      inicioPrevisto: dados.inicioPrevisto ?? null,
      fimPrevisto: dados.fimPrevisto ?? null,
      duracaoEstimadaEmMin: dados.duracaoEstimadaEmMin ?? null,
      prioridade: dados.prioridade ?? "NORMAL",
      ajusteAutomatico: dados.ajusteAutomatico ?? false,
      eRotina: dados.eRotina ?? false,
      frequencia: dados.frequencia ?? null,
      usuarioId: usuarioId,
      status: "PENDENTE",
      estaConcluida: false,
    },
  });
}
