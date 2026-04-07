import { prisma } from "@/lib/prisma";

import { AtualizarTagDTO, CriarTagDTO } from "./tags.dto";
import {
  atualizarTag as atualizarTagRepo,
  buscarTagPorId,
  buscarTodasTags,
  criarTag,
  deletarTagPorId,
} from "./tags.repository";

// REGRAS DE NEGÓCIO

export async function listarTags(usuarioId: string) {
  return buscarTodasTags(usuarioId);
}

export async function cadastrarTag(dados: CriarTagDTO, usuarioId: string) {
  // Verificar se já existe uma tag com o mesmo nome para o usuário
  const tagExistente = await prisma.tag.findFirst({
    where: { usuarioId, nome: dados.nome },
  });
  if (tagExistente) {
    throw new Error("Já existe uma tag com este nome.");
  }

  return criarTag(dados, usuarioId);
}

export async function atualizarTag(
  id: string,
  usuarioId: string,
  dados: AtualizarTagDTO,
) {
  const tag = await buscarTagPorId(id, usuarioId);
  if (!tag) {
    throw new Error("Tag não encontrada ou não pertence ao usuário.");
  }

  // Se está atualizando o nome, verificar se já existe outra tag com o mesmo nome
  if (dados.nome) {
    const tagComMesmoNome = await prisma.tag.findFirst({
      where: { usuarioId, nome: dados.nome, id: { not: id } },
    });
    if (tagComMesmoNome) {
      throw new Error("Já existe uma tag com este nome.");
    }
  }

  return atualizarTagRepo(id, usuarioId, dados);
}

export async function deletarTag(id: string, usuarioId: string) {
  const tag = await buscarTagPorId(id, usuarioId);
  if (!tag) {
    throw new Error("Tag não encontrada ou não pertence ao usuário.");
  }

  // Verificar se a tag está sendo usada em tarefas ou eventos
  const itensUsandoTag = await prisma.itemTag.count({
    where: { tagId: id },
  });
  if (itensUsandoTag > 0) {
    throw new Error("Não é possível deletar uma tag que está sendo usada em tarefas ou eventos.");
  }

  return deletarTagPorId(id, usuarioId);
}
