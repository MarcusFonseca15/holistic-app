import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

import {
  AtualizarSubtarefaDTO,
  AtualizarTarefaDTO,
  CriarSubtarefaDTO,
  CriarTarefaDTO,
  SincronizarSubtarefaDTO,
} from "./tarefas.dto";

export async function buscarTodasTarefas(usuarioId: string, termo?: string) {
  return prisma.tarefa.findMany({
    where: {
      usuarioId,
      ...(termo && {
        OR: [
          { titulo: { contains: termo, mode: "insensitive" } },
          { descricao: { contains: termo, mode: "insensitive" } },
        ],
      }),
    },
    include: { subtarefas: { orderBy: { ordem: "asc" } } },
    orderBy: [{ prioridade: "asc" }, { fimPrevisto: "asc" }],
  });
}

export async function buscarTarefasFlutuantes(usuarioId: string) {
  return prisma.tarefa.findMany({
    where: {
      usuarioId,
      estaConcluida: false,
      OR: [{ prioridade: "NORMAL" }, { prioridade: null }],
    },
    include: { subtarefas: { orderBy: { ordem: "asc" } } },
    orderBy: { criadaEm: "asc" },
  });
}
//Tarefas pendentes além do deadline
//ordenada em ALTA > MEDIA > BAIXA, da mais antiga > recente
export async function buscarTarefasAtrasadas(usuarioId: string) {
  return prisma.tarefa.findMany({
    where: {
      usuarioId,
      estaConcluida: false,
      fimPrevisto: { lt: new Date() },
      prioridade: { in: ["BAIXA", "MEDIA", "ALTA"] },
    },
    include: { subtarefas: { orderBy: { ordem: "asc" } } },
    orderBy: [{ prioridade: "desc" }, { fimPrevisto: "asc" }],
  });
}

export async function buscarTarefaPorId(id: string, usuarioId: string) {
  return prisma.tarefa.findUnique({
    where: { id, usuarioId },
    include: { subtarefas: { orderBy: { ordem: "asc" } } },
  });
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
      cor: dados.cor ?? null,

      subtarefas: dados.subtarefas?.length
        ? {
            create: dados.subtarefas.map((s, index) => ({
              titulo: s.titulo,
              ordem: s.ordem ?? index,
            })),
          }
        : undefined,
    },
    include: { subtarefas: { orderBy: { ordem: "asc" } } },
  });
}

export async function atualizarTarefa(
  id: string,
  usuarioId: string,
  dados: Omit<AtualizarTarefaDTO, "subtarefas">,
) {
  return prisma.tarefa.update({
    where: { id, usuarioId },
    data: dados,
    include: { subtarefas: { orderBy: { ordem: "asc" } } },
  });
}

export async function deletarTarefaPorId(id: string, usuarioId: string) {
  return prisma.tarefa.delete({
    where: { id, usuarioId },
  });
}

// --- Sincronização de subtarefas no PUT da tarefa ---
//Estratégia: deletar as que sumiram da lista, atualizar as que têm id, criar as novas
export async function sincronizarSubtarefas(
  tarefaId: string,
  subtarefas: SincronizarSubtarefaDTO[],
) {
  const idsRecebidos = subtarefas
    .filter((s) => s.id)
    .map((s) => s.id as string);

  // remove subtarefas que não vieram na lista (são deletadas no frontend)
  await prisma.subtarefa.deleteMany({
    where: { tarefaId, id: { notIn: idsRecebidos } },
  });

  // atualiza as existentes e cria as novas em paralelo
  await Promise.all(
    subtarefas.map((s, index) => {
      if (s.id) {
        return prisma.subtarefa.update({
          where: { id: s.id },
          data: { titulo: s.titulo, ordem: s.ordem ?? index },
        });
      }
      return prisma.subtarefa.create({
        data: { tarefaId, titulo: s.titulo, ordem: s.ordem ?? index },
      });
    }),
  );
}

// --- Subtarefas individuais ---

export async function criarSubtarefaIndividual(
  tarefaId: string,
  dados: CriarSubtarefaDTO,
) {
  // calcula a próxima ordem disponível
  const count = await prisma.subtarefa.count({ where: { tarefaId } });
  return prisma.subtarefa.create({
    data: { tarefaId, titulo: dados.titulo, ordem: dados.ordem ?? count },
  });
}

export async function atualizarSubtarefa(
  id: string,
  dados: AtualizarSubtarefaDTO,
) {
  return prisma.subtarefa.update({ where: { id }, data: dados });
}

export async function deletarSubtarefa(id: string) {
  return prisma.subtarefa.delete({ where: { id } });
}

export async function buscarSubtarefaPorId(id: string) {
  return prisma.subtarefa.findUnique({ where: { id } });
}

export async function listarTarefasPorData(
  usuarioId: string,
  startUtc: Date,
  endUtc: Date,
  termo?: string,
  page = 1,
  limit = 100,
) {
  const take = Math.min(limit, 1000);
  const skip = (Math.max(page, 1) - 1) * take;

  const andClauses: Prisma.TarefaWhereInput[] = [];

  // termo (opcional)
  if (termo && termo.trim()) {
    andClauses.push({
      OR: [
        { titulo: { contains: termo, mode: "insensitive" } },
        { descricao: { contains: termo, mode: "insensitive" } },
      ],
    });
  }

  // Filtrar APENAS por inicioPrevisto e fimPrevisto
  // Intersecção: inicioPrevisto <= endUtc AND fimPrevisto >= startUtc
  andClauses.push({
    AND: [
      { inicioPrevisto: { lte: endUtc } },
      { fimPrevisto: { gte: startUtc } },
    ],
  });

  const where: Prisma.TarefaWhereInput = {
    usuarioId,
    AND: andClauses,
  };

  const [tarefas, total] = await Promise.all([
    prisma.tarefa.findMany({
      where,
      include: { subtarefas: { orderBy: { ordem: "asc" } } },
      orderBy: [
        { prioridade: "asc" },
        { inicioPrevisto: "asc" },
      ],
      take,
      skip,
    }),
    prisma.tarefa.count({ where }),
  ]);

  return { tarefas, total, page: Math.max(page, 1), limit: take };
}