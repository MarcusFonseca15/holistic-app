import { prisma } from "@/lib/prisma";

import type {
  AtualizarEventoInput,
  CriarEventoInput,
  EventoBase,
  IEventoRepository,
  ListaEventosPorDataResult,
} from "../interfaces/Eventos/IEventoRepository";

export class EventoRepositoryCloud implements IEventoRepository {
  async buscarTodos(usuarioId: string, termo?: string): Promise<EventoBase[]> {
    return prisma.evento.findMany({
      where: {
        usuarioId,
        ...(termo && {
          OR: [
            { titulo: { contains: termo, mode: "insensitive" } },
            { descricao: { contains: termo, mode: "insensitive" } },
          ],
        }),
      },
      include: { tags: true },
    }) as unknown as EventoBase[];
  }

  async buscarPorId(id: string, usuarioId: string): Promise<EventoBase | null> {
    return prisma.evento.findUnique({
      where: { id, usuarioId },
      include: { tags: true },
    }) as unknown as EventoBase | null;
  }

  async criar(dados: CriarEventoInput, usuarioId: string): Promise<EventoBase> {
    return prisma.evento.create({
      data: {
        titulo: dados.titulo,
        descricao: dados.descricao ?? null,
        dataInicio: dados.dataInicio,
        dataFim: dados.dataFim,
        duracaoEstimadaEmMin: dados.duracaoEstimadaEmMin ?? null,
        frequencia: dados.frequencia ? (dados.frequencia as any) : null,
        eRotina: dados.eRotina ?? false,
        local: dados.local ?? null,
        usuarioId,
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
    return prisma.evento.update({
      where: { id, usuarioId },
      data: {
        titulo: dados.titulo,
        descricao: dados.descricao,
        dataInicio: dados.dataInicio,
        dataFim: dados.dataFim,
        duracaoEstimadaEmMin: dados.duracaoEstimadaEmMin,
        frequencia: dados.frequencia ? (dados.frequencia as any) : undefined,
        eRotina: dados.eRotina,
        local: dados.local,
        cor: dados.cor,
      },
      include: { tags: true },
    }) as unknown as EventoBase;
  }

  async deletar(id: string, usuarioId: string): Promise<void> {
    await prisma.evento.delete({ where: { id, usuarioId } });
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
          { titulo: { contains: termo, mode: "insensitive" } },
          { descricao: { contains: termo, mode: "insensitive" } },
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
      AND: andClauses,
    };

    const [eventos, total] = await Promise.all([
      prisma.evento.findMany({
        where,
        include: { tags: true },
        orderBy: [{ dataInicio: "asc" }],
        take,
        skip,
      }),
      prisma.evento.count({ where }),
    ]);

    return {
      eventos: eventos as unknown as EventoBase[],
      total,
      page: Math.max(page, 1),
      limit: take,
    };
  }
}
