import type { Prisma } from "@/generated/prisma-local";
import { prismaLocal } from "@/lib/prisma-local"; // client SQLite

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
  subtarefas: {
    where: { deletadoEm: null }, // ignora soft-deleted
    orderBy: { ordem: "asc" as const },
  },
  tags: {
    where: { deletadoEm: null },
    include: { tag: true },
  },
};

// Filtro padrão que exclui registros soft-deleted
const ATIVO = { deletadoEm: null };

export class TarefaRepositoryLocal implements ITarefaRepository {
  async buscarTodas(usuarioId: string, termo?: string): Promise<TarefaBase[]> {
    return prismaLocal.tarefa.findMany({
      where: {
        usuarioId,
        ...ATIVO,
        ...(termo && {
          OR: [
            { titulo: { contains: termo } },
            { descricao: { contains: termo } },
          ],
        }),
      },
      include: INCLUDE_SUBTAREFAS,
      orderBy: { criadaEm: "desc" },
    }) as unknown as TarefaBase[];
  }

  async buscarPorId(id: string, usuarioId: string): Promise<TarefaBase | null> {
    return prismaLocal.tarefa.findFirst({
      where: { id, usuarioId, ...ATIVO },
      include: INCLUDE_SUBTAREFAS,
    }) as unknown as TarefaBase | null;
  }

  async buscarFlutuantes(usuarioId: string): Promise<TarefaBase[]> {
    return prismaLocal.tarefa.findMany({
      where: {
        usuarioId,
        estaConcluida: false,
        ...ATIVO,
        OR: [{ prioridade: "NORMAL" }, { prioridade: null }],
      },
      include: INCLUDE_SUBTAREFAS,
      orderBy: { criadaEm: "asc" },
    }) as unknown as TarefaBase[];
  }

  async buscarAtrasadas(usuarioId: string): Promise<TarefaBase[]> {
    return prismaLocal.tarefa.findMany({
      where: {
        usuarioId,
        estaConcluida: false,
        ...ATIVO,
        fimPrevisto: { lt: new Date() },
        prioridade: { in: ["BAIXA", "MEDIA", "ALTA"] },
      },
      include: INCLUDE_SUBTAREFAS,
      orderBy: [{ prioridade: "desc" }, { fimPrevisto: "asc" }],
    }) as unknown as TarefaBase[];
  }

  async criar(dados: CriarTarefaInput, usuarioId: string): Promise<TarefaBase> {
    return prismaLocal.tarefa.create({
      data: {
        titulo: dados.titulo,
        descricao: dados.descricao ?? null,
        inicioPrevisto: dados.inicioPrevisto ?? null,
        fimPrevisto: dados.fimPrevisto ?? null,
        duracaoEstimadaEmMin: dados.duracaoEstimadaEmMin ?? null,
        prioridade: dados.prioridade ?? "NORMAL",
        ajusteAutomatico: dados.ajusteAutomatico ?? false,
        eRotina: dados.eRotina ?? false,
        frequencia: dados.frequencia ?? "NENHUMA",
        usuarioId,
        status: "PENDENTE",
        estaConcluida: false,
        sincronizado: false, // marcado para sync
        cor: dados.cor ?? null,
        subtarefas: dados.subtarefas?.length
          ? {
              create: dados.subtarefas.map((s, i) => ({
                titulo: s.titulo,
                ordem: s.ordem ?? i,
                sincronizado: false,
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
    return prismaLocal.tarefa.update({
      where: { id },
      data: {
        ...rest,
        sincronizado: false, // qualquer alteração precisa re-sincronizar
        atualizadoEm: new Date(),
      },
      include: INCLUDE_SUBTAREFAS,
    }) as unknown as TarefaBase;
  }

  async deletar(id: string, _usuarioId: string): Promise<void> {
    await prismaLocal.tarefa.update({
      where: { id },
      data: {
        deletadoEm: new Date(),
        sincronizado: false,
      },
    });
  }

  async buscarSubtarefaPorId(id: string): Promise<SubtarefaBase | null> {
    return prismaLocal.subtarefa.findFirst({
      where: { id, deletadoEm: null },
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
        ? prismaLocal.subtarefa.update({
            where: { id: sub.id },
            data: {
              titulo: sub.titulo,
              ordem: sub.ordem ?? index,
              sincronizado: false,
              atualizadoEm: new Date(),
            },
          })
        : prismaLocal.subtarefa.create({
            data: {
              tarefaId,
              titulo: sub.titulo,
              ordem: sub.ordem ?? index,
              sincronizado: false,
            },
          }),
    );

    await prismaLocal.$transaction([
      prismaLocal.subtarefa.deleteMany({
        where: { tarefaId, id: { notIn: idsRecebidos } },
      }),
      ...operations,
    ]);
  }

  async criarSubtarefaIndividual(
    tarefaId: string,
    dados: CriarSubtarefaInput,
  ): Promise<SubtarefaBase> {
    const count = await prismaLocal.subtarefa.count({ where: { tarefaId } });
    return prismaLocal.subtarefa.create({
      data: {
        tarefaId,
        titulo: dados.titulo,
        ordem: dados.ordem ?? count,
        sincronizado: false,
      },
    }) as unknown as SubtarefaBase;
  }

  async atualizarSubtarefa(
    id: string,
    dados: AtualizarSubtarefaInput,
  ): Promise<SubtarefaBase> {
    return prismaLocal.subtarefa.update({
      where: { id },
      data: {
        ...dados,
        sincronizado: false,
        atualizadoEm: new Date(),
      },
    }) as unknown as SubtarefaBase;
  }

  async deletarSubtarefa(id: string): Promise<void> {
    await prismaLocal.subtarefa.update({
      where: { id },
      data: {
        deletadoEm: new Date(),
        sincronizado: false,
      },
    });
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
          { titulo: { contains: termo } },
          { descricao: { contains: termo } },
        ],
      });
    }

    // ✅ APENAS inicioPrevisto e fimPrevisto, sem concluidaEm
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
      ...ATIVO,
      AND: andClauses,
    };

    const [tarefas, total] = await Promise.all([
      prismaLocal.tarefa.findMany({
        where,
        include: INCLUDE_SUBTAREFAS,
        orderBy: [{ prioridade: "asc" }, { inicioPrevisto: "asc" }],
        take,
        skip,
      }),
      prismaLocal.tarefa.count({ where }),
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
          { titulo: { contains: termo } },
          { descricao: { contains: termo } },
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
      ...ATIVO,
      AND: andClauses,
    };

    const [tarefas, total] = await Promise.all([
      prismaLocal.tarefa.findMany({
        where,
        include: INCLUDE_SUBTAREFAS,
        orderBy: [{ criadaEm: "asc" }],
        take,
        skip,
      }),
      prismaLocal.tarefa.count({ where }),
    ]);

    return {
      tarefas: tarefas as unknown as TarefaBase[],
      total,
      page: Math.max(page, 1),
      limit: take,
    };
  }
}
