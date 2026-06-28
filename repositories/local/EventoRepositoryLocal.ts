import { prismaLocal } from "@/lib/prisma-local";

import type {
  AtualizarEventoInput,
  CriarEventoInput,
  EventoBase,
  IEventoRepository,
} from "../interfaces/Eventos/IEventoRepository";

export class EventoRepositoryLocal implements IEventoRepository {
  async buscarTodos(usuarioId: string, termo?: string): Promise<EventoBase[]> {
    return prismaLocal.evento.findMany({
      where: {
        usuarioId,
        deletadoEm: null,
        ...(termo && {
          OR: [
            { titulo: { contains: termo } },
            { descricao: { contains: termo } },
          ],
        }),
      },
      include: { tags: true },
    }) as unknown as EventoBase[];
  }

  async buscarPorId(id: string, usuarioId: string): Promise<EventoBase | null> {
    return prismaLocal.evento.findFirst({
      where: { id, usuarioId, deletadoEm: null },
      include: { tags: true },
    }) as unknown as EventoBase | null;
  }

  async criar(dados: CriarEventoInput, usuarioId: string): Promise<EventoBase> {
    return prismaLocal.evento.create({
      data: {
        titulo: dados.titulo,
        descricao: dados.descricao ?? null,
        dataInicio: dados.dataInicio,
        dataFim: dados.dataFim,
        // duracaoEstimadaEmMin não existe no schema local
        frequencia: dados.frequencia ?? null,
        eRotina: dados.eRotina ?? false,
        local: dados.local ?? null,
        usuarioId,
        sincronizado: false,
        cor: dados.cor ?? null,
      },
      include: { tags: true },
    }) as unknown as EventoBase;
  }

  async atualizar(
    id: string,
    usuarioId: string,
    dados: AtualizarEventoInput,
  ): Promise<EventoBase> {
    return prismaLocal.evento.update({
      where: { id, usuarioId },
      data: {
        titulo: dados.titulo,
        descricao: dados.descricao,
        dataInicio: dados.dataInicio,
        dataFim: dados.dataFim,
        // duracaoEstimadaEmMin não existe no schema local
        frequencia: dados.frequencia,
        eRotina: dados.eRotina,
        local: dados.local,
        cor: dados.cor,
        sincronizado: false,
        atualizadoEm: new Date(),
      },
      include: { tags: true },
    }) as unknown as EventoBase;
  }

  async deletar(id: string, usuarioId: string): Promise<void> {
    await prismaLocal.evento.update({
      where: { id, usuarioId },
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
  ) {
    const take = Math.min(limit, 1000);
    const skip = (Math.max(page, 1) - 1) * take;

    const andClauses: any[] = [];

    if (termo && termo.trim()) {
      andClauses.push({
        OR: [
          { titulo: { contains: termo } },
          { descricao: { contains: termo } },
        ],
      });
    }

    // Eventos que intersectam o intervalo de datas (ambas datas são obrigatórias)
    andClauses.push({
      AND: [
        { dataInicio: { lte: endUtc } },
        { dataFim: { gte: startUtc } },
      ],
    });

    const where: any = {
      usuarioId,
      deletadoEm: null,
      AND: andClauses,
    };

    const [eventos, total] = await Promise.all([
      prismaLocal.evento.findMany({
        where,
        include: { tags: true },
        orderBy: [{ dataInicio: "asc" }],
        take,
        skip,
      }),
      prismaLocal.evento.count({ where }),
    ]);

    return {
      eventos: eventos as unknown as EventoBase[],
      total,
      page: Math.max(page, 1),
      limit: take,
    };
  }
}
