import { prisma } from "@/lib/prisma";

import { AtualizarTagDTO, CriarTagDTO } from "./tags.dto";

export async function buscarTodasTags(usuarioId: string) {
  return prisma.tag.findMany({
    where: { usuarioId },
    include: { itens: true },
  });
}

export async function buscarTagPorId(id: string, usuarioId: string) {
  return prisma.tag.findUnique({
    where: { id, usuarioId },
    include: { itens: true },
  });
}

export async function criarTag(dados: CriarTagDTO, usuarioId: string) {
  return prisma.tag.create({
    data: {
      nome: dados.nome,
      cor: dados.cor,
      usuarioId: usuarioId,
    },
    include: { itens: true },
  });
}

export async function atualizarTag(
  id: string,
  usuarioId: string,
  dados: AtualizarTagDTO,
) {
  return prisma.tag.update({
    where: { id, usuarioId },
    data: dados,
    include: { itens: true },
  });
}

export async function deletarTagPorId(id: string, usuarioId: string) {
  return prisma.tag.delete({
    where: { id, usuarioId },
  });
}
