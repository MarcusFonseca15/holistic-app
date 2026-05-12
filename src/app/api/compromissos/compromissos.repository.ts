import { prisma } from "@/lib/prisma";

import type { AtualizarCompromissoDTO, BlocoCompromisso } from "./compromissos.dto";

/**
 * Busca todos os compromissos da rotina do usuário, ordenados por dia e hora.
 */
export async function buscarTodosCompromissos(usuarioId: string) {
  return prisma.compromisso.findMany({
    where: { usuarioId },
    orderBy: [{ diaSemana: "asc" }, { horaInicio: "asc" }],
  });
}

export async function buscarCompromissoPorId(id: string, usuarioId: string) {
  return prisma.compromisso.findUnique({
    where: { id, usuarioId },
  });
}

/**
 * Cria múltiplos blocos de um mesmo compromisso em uma única transação.
 * Cada bloco vira um registro — mesmo título, dias/horários diferentes.
 * Retorna todos os registros criados.
 */
export async function criarCompromissos(
  titulo: string,
  descricao: string | undefined,
  tipo: string,
  blocos: BlocoCompromisso[],
  usuarioId: string,
) {
  return prisma.$transaction(
    blocos.map((bloco) =>
      prisma.compromisso.create({
        data: {
          titulo,
          descricao: descricao ?? null,
          tipo: tipo as any,
          diaSemana: bloco.diaSemana as any,
          horaInicio: bloco.horaInicio,
          horaFim: bloco.horaFim,
          usuarioId,
        },
      }),
    ),
  );
}

/**
 * Atualiza um compromisso individual (editado um por vez na grade).
 */
export async function atualizarCompromisso(
  id: string,
  usuarioId: string,
  dados: AtualizarCompromissoDTO,
) {
  return prisma.compromisso.update({
    where: { id, usuarioId },
    data: {
      ...(dados.titulo !== undefined && { titulo: dados.titulo }),
      ...(dados.descricao !== undefined && { descricao: dados.descricao }),
      ...(dados.tipo !== undefined && { tipo: dados.tipo as any }),
      ...(dados.diaSemana !== undefined && { diaSemana: dados.diaSemana as any }),
      ...(dados.horaInicio !== undefined && { horaInicio: dados.horaInicio }),
      ...(dados.horaFim !== undefined && { horaFim: dados.horaFim }),
    },
  });
}

/**
 * Deleta um compromisso individual.
 */
export async function deletarCompromissoPorId(id: string, usuarioId: string) {
  return prisma.compromisso.delete({ where: { id, usuarioId } });
}