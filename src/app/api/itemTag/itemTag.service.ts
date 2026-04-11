import {
  buscarTarefasPorNomeTags,
  buscarEventosPorNomeTags,
} from "./itemTag.repository";
import { BuscarPorTagsDTO } from "./itemTag.dto";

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
