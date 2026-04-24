import { prisma } from "@/lib/prisma";

import { AtualizarEventoDTO, CriarEventoDTO } from "./eventos.dto";

export async function buscarTodosEventos(usuarioId: string, termo?: string) {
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
  });
}

export async function buscarEventoPorId(id: string, usuarioId: string) {
  return prisma.evento.findUnique({
    where: { id, usuarioId },
    include: { tags: true },
  });
}

export async function criarEvento(dados: CriarEventoDTO, usuarioId: string) {
  return prisma.evento.create({
    data: {
      titulo: dados.titulo,
      descricao: dados.descricao ?? null,
      dataInicio: dados.dataInicio ?? null,
      dataFim: dados.dataFim ?? null,
      duracaoEstimadaEmMin: dados.duracaoEstimadaEmMin ?? null,
      frequencia: dados.frequencia,
      eRotina: dados.eRotina ?? false,
      local: dados.local ?? null,
      usuarioId: usuarioId,
      /*
      tags: {
        create: dados.tagsIds?.map((tagId) => ({
          tag: { connect: { id: tagId } },
        })),
      },*/
    },

    //include: { tags: { include: { tag: true } } }, //retorna as tags criadas
  });
}

export async function atualizarEvento(
  id: string,
  usuarioId: string,
  dados: AtualizarEventoDTO,
) {
  return prisma.evento.update({
    where: { id, usuarioId },
    data: dados,
  });
}

export async function deletarEventoPorId(id: string, usuarioId: string) {
  return prisma.evento.delete({
    where: { id, usuarioId },
  });
}

//------ ROTINAS ------

export async function buscarRotinaEventos(usuarioId) {}
