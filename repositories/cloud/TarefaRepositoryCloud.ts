import { Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma"; // client Neon/PostgreSQL

import type {
  AtualizarSubtarefaInput,
  AtualizarTarefaInput,
  CriarSubtarefaInput,
  CriarTarefaInput,
  ITarefaRepository,
  ListaTarefasPorDataResult,
  SincronizarSubtarefaInput,
  SubtarefaBase,
  TarefaBase,
} from "../interfaces/Tarefas/ItarefaRepository";

const INCLUDE_SUBTAREFAS = {
  subtarefas: { orderBy: { ordem: "asc" as const } },
  tags: { include: { tag: true } },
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
        cor: dados.cor ?? null,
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

  async buscarSubtarefaPorId(id: string): Promise<SubtarefaBase | null> {
    return prisma.subtarefa.findUnique({
      where: { id },
    }) as unknown as SubtarefaBase | null;
  }

  async sincronizarSubtarefas(
    tarefaId: string,
    subtarefas: SincronizarSubtarefaInput[],
  ): Promise<void> {
    const idsRecebidos = subtarefas
      .filter((sub) => sub.id)
      .map((sub) => sub.id as string);

    const operations = subtarefas.map((sub, index) =>
      sub.id
        ? prisma.subtarefa.update({
            where: { id: sub.id },
            data: { titulo: sub.titulo, ordem: sub.ordem ?? index },
          })
        : prisma.subtarefa.create({
            data: {
              tarefaId,
              titulo: sub.titulo,
              ordem: sub.ordem ?? index,
            },
          }),
    );

    await prisma.$transaction([
      prisma.subtarefa.deleteMany({
        where: { tarefaId, id: { notIn: idsRecebidos } },
      }),
      ...operations,
    ]);
  }

  async criarSubtarefaIndividual(
    tarefaId: string,
    dados: CriarSubtarefaInput,
  ): Promise<SubtarefaBase> {
    const count = await prisma.subtarefa.count({ where: { tarefaId } });
    return prisma.subtarefa.create({
      data: {
        tarefaId,
        titulo: dados.titulo,
        ordem: dados.ordem ?? count,
      },
    }) as unknown as SubtarefaBase;
  }

  async atualizarSubtarefa(
    id: string,
    dados: AtualizarSubtarefaInput,
  ): Promise<SubtarefaBase> {
    return prisma.subtarefa.update({
      where: { id },
      data: dados,
    }) as unknown as SubtarefaBase;
  }

  async deletarSubtarefa(id: string): Promise<void> {
    await prisma.subtarefa.delete({ where: { id } });
  }

  async listarPorData(
    usuarioId: string,
    startUtc: Date,
    endUtc: Date,
    termo?: string,
    page = 1,
    limit = 100,
  ): Promise<ListaTarefasPorDataResult> {
    const take = Math.min(limit, 1000);
    const skip = (Math.max(page, 1) - 1) * take;

    const andClauses: Prisma.TarefaWhereInput[] = [];

    if (termo && termo.trim()) {
      andClauses.push({
        OR: [
          { titulo: { contains: termo, mode: "insensitive" } },
          { descricao: { contains: termo, mode: "insensitive" } },
        ],
      });
    }

    // ✅ APENAS por inicioPrevisto e fimPrevisto
    // Sem filtrar por concluidaEm
    andClauses.push({
      AND: [
        { inicioPrevisto: { not: null } },
        { fimPrevisto: { not: null } },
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
        include: INCLUDE_SUBTAREFAS,
        orderBy: [{ prioridade: "asc" }, { inicioPrevisto: "asc" }],
        take,
        skip,
      }),
      prisma.tarefa.count({ where }),
    ]);

    return {
      tarefas: tarefas as unknown as TarefaBase[],
      total,
      page: Math.max(page, 1),
      limit: take,
    };
  }

  async listarPorIntervaloCriacao(
    usuarioId: string,
    startUtc: Date,
    endUtc: Date,
    termo?: string,
    page = 1,
    limit = 100,
  ): Promise<ListaTarefasPorDataResult> {
    const take = Math.min(limit, 1000);
    const skip = (Math.max(page, 1) - 1) * take;

    const andClauses: Prisma.TarefaWhereInput[] = [];

    if (termo && termo.trim()) {
      andClauses.push({
        OR: [
          { titulo: { contains: termo, mode: "insensitive" } },
          { descricao: { contains: termo, mode: "insensitive" } },
        ],
      });
    }

    // Filtrar por data de criação criadaEm
    andClauses.push({
      criadaEm: {
        gte: startUtc,
        lte: endUtc,
      },
    });

    const where: Prisma.TarefaWhereInput = {
      usuarioId,
      AND: andClauses,
    };

    const [tarefas, total] = await Promise.all([
      prisma.tarefa.findMany({
        where,
        include: INCLUDE_SUBTAREFAS,
        orderBy: [{ criadaEm: "asc" }],
        take,
        skip,
      }),
      prisma.tarefa.count({ where }),
    ]);

    return {
      tarefas: tarefas as unknown as TarefaBase[],
      total,
      page: Math.max(page, 1),
      limit: take,
    };
  }
}
