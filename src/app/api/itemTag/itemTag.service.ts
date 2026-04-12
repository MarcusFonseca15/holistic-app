import {
  buscarTarefasPorNomeTags,
  buscarEventosPorNomeTags,
  criarItemTag as criarItemTagRepo,
} from "./itemTag.repository";
import { BuscarPorTagsDTO, CriarItemTagDTO } from "./itemTag.dto";
import { prisma } from "@/lib/prisma";

// Orquestra a busca de tarefas e/ou eventos por nomes de tags
export async function buscarItemsPorTagsNomeService(
  usuarioId: string,
  params: BuscarPorTagsDTO
) {
  const { tags, tipo } = params;

  if (tipo === "TAREFA") {
    return buscarTarefasPorNomeTags(usuarioId, tags);
  } else if (tipo === "EVENTO") {
    return buscarEventosPorNomeTags(usuarioId, tags);
  } else {
    // AMBOS - retorna tarefas e eventos
    const [tarefas, eventos] = await Promise.all([
      buscarTarefasPorNomeTags(usuarioId, tags),
      buscarEventosPorNomeTags(usuarioId, tags),
    ]);
    return { tarefas, eventos };
  }
}

// Criar novo ItemTag
export async function cadastrarItemTag(
  dados: CriarItemTagDTO,
  usuarioId: string
) {
  // Verificar se a tag existe e pertence ao usuário
  const tag = await prisma.tag.findUnique({
    where: { id: dados.tagId },
  });
  if (!tag || tag.usuarioId !== usuarioId) {
    throw new Error("Tag não encontrada ou não pertence ao usuário.");
  }

  // Se for tarefa, verificar se existe e pertence ao usuário
  if (dados.tarefaId) {
    const tarefa = await prisma.tarefa.findUnique({
      where: { id: dados.tarefaId },
    });
    if (!tarefa || tarefa.usuarioId !== usuarioId) {
      throw new Error("Tarefa não encontrada ou não pertence ao usuário.");
    }

    // Verificar se já existe ItemTag para essa tarefa e tag
    const itemExistente = await prisma.itemTag.findFirst({
      where: {
        tagId: dados.tagId,
        tarefaId: dados.tarefaId,
      },
    });
    if (itemExistente) {
      throw new Error("Esta tag já está associada a essa tarefa.");
    }
  }

  // Se for evento, verificar se existe e pertence ao usuário
  if (dados.eventoId) {
    const evento = await prisma.evento.findUnique({
      where: { id: dados.eventoId },
    });
    if (!evento || evento.usuarioId !== usuarioId) {
      throw new Error("Evento não encontrado ou não pertence ao usuário.");
    }

    // Verificar se já existe ItemTag para esse evento e tag
    const itemExistente = await prisma.itemTag.findFirst({
      where: {
        tagId: dados.tagId,
        eventoId: dados.eventoId,
      },
    });
    if (itemExistente) {
      throw new Error("Esta tag já está associada a esse evento.");
    }
  }

  return criarItemTagRepo(dados);
}
