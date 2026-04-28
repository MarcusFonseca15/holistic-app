import { prisma } from "@/lib/prisma"; // client Neon/PostgreSQL

import type {
  AtualizarTarefaInput,
  CriarTarefaInput,
  ITarefaRepository,
  TarefaBase,
} from "../interfaces/Tarefas/ItarefaRepository";

const INCLUDE_SUBTAREFAS = {
  subtarefas: { orderBy: { ordem: "asc" as const } },
};

export class TarefaRepositoryCloud implements ITarefaRepository {
  async buscarTodas(usuarioId: string, termo?: string): Promise<TarefaBase[]> {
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
      include: INCLUDE_SUBTAREFAS,
      orderBy: [{ prioridade: "asc" }, { fimPrevisto: "asc" }],
    }) as unknown as TarefaBase[];
  }

  async buscarPorId(id: string, usuarioId: string): Promise<TarefaBase | null> {
    return prisma.tarefa.findUnique({
      where: { id, usuarioId },
      include: INCLUDE_SUBTAREFAS,
    }) as unknown as TarefaBase | null;
  }

  async buscarFlutuantes(usuarioId: string): Promise<TarefaBase[]> {
    return prisma.tarefa.findMany({
      where: {
        usuarioId,
        estaConcluida: false,
        OR: [{ prioridade: "NORMAL" }, { prioridade: null }],
      },
      include: INCLUDE_SUBTAREFAS,
      orderBy: { criadaEm: "asc" },
    }) as unknown as TarefaBase[];
  }

  async buscarAtrasadas(usuarioId: string): Promise<TarefaBase[]> {
    return prisma.tarefa.findMany({
      where: {
        usuarioId,
        estaConcluida: false,
        fimPrevisto: { lt: new Date() },
        prioridade: { in: ["BAIXA", "MEDIA", "ALTA"] },
      },
      include: INCLUDE_SUBTAREFAS,
      orderBy: [{ prioridade: "desc" }, { fimPrevisto: "asc" }],
    }) as unknown as TarefaBase[];
  }

  async criar(dados: CriarTarefaInput, usuarioId: string): Promise<TarefaBase> {
    return prisma.tarefa.create({
      data: {
        titulo: dados.titulo,
        descricao: dados.descricao ?? null,
        inicioPrevisto: dados.inicioPrevisto ?? null,
        fimPrevisto: dados.fimPrevisto ?? null,
        duracaoEstimadaEmMin: dados.duracaoEstimadaEmMin ?? null,
        prioridade: (dados.prioridade as any) ?? "NORMAL",
        ajusteAutomatico: dados.ajusteAutomatico ?? false,
        eRotina: dados.eRotina ?? false,
        frequencia: (dados.frequencia as any) ?? null,
        usuarioId,
        status: "PENDENTE",
        estaConcluida: false,
        subtarefas: dados.subtarefas?.length
          ? {
              create: dados.subtarefas.map((s, i) => ({
                titulo: s.titulo,
                ordem: s.ordem ?? i,
              })),
            }
          : undefined,
      },
      include: INCLUDE_SUBTAREFAS,
    }) as unknown as TarefaBase;
  }

  async atualizar(
    id: string,
    usuarioId: string,
    dados: AtualizarTarefaInput,
  ): Promise<TarefaBase> {
    const { subtarefas, ...rest } = dados as any;
    return prisma.tarefa.update({
      where: { id, usuarioId },
      data: rest,
      include: INCLUDE_SUBTAREFAS,
    }) as unknown as TarefaBase;
  }

  async deletar(id: string, usuarioId: string): Promise<void> {
    await prisma.tarefa.delete({ where: { id, usuarioId } });
  }
}
