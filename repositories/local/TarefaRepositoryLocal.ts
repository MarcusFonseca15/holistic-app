import { prismaLocal } from "@/lib/prisma-local"; // client SQLite

import type {
  AtualizarTarefaInput,
  CriarTarefaInput,
  ITarefaRepository,
  TarefaBase,
} from "../interfaces/Tarefas/ItarefaRepository";

const INCLUDE_SUBTAREFAS = {
  subtarefas: {
    where: { deletadoEm: null }, // ignora soft-deleted
    orderBy: { ordem: "asc" as const },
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

  /**
   * Soft delete: não remove o registro, apenas marca deletadoEm.
   * O sync engine vai propagar a deleção para a nuvem e só então limpar o local.
   */
  async deletar(id: string, _usuarioId: string): Promise<void> {
    await prismaLocal.tarefa.update({
      where: { id },
      data: {
        deletadoEm: new Date(),
        sincronizado: false,
      },
    });
  }
}
