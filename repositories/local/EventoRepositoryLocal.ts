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
}
