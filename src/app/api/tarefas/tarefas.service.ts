import {
  AtualizarSubtarefaDTO,
  AtualizarTarefaDTO,
  CriarSubtarefaDTO,
  CriarTarefaDTO,
} from "./tarefas.dto";
import {
  atualizarSubtarefa as atualizarSubtarefaRepo,
  atualizarTarefa as atualizarTarefaRepo,
  buscarSubtarefaPorId,
  buscarTarefaPorId,
  buscarTodasTarefas,
  criarSubtarefaIndividual,
  criarTarefa,
  deletarSubtarefa as deletarSubtarefaRepo,
  deletarTarefaPorId,
  sincronizarSubtarefas,
} from "./tarefas.repository";

//REGRAS DE NEGOCIO

export async function listarTarefas(usuarioId: string, termo?: string) {
  return buscarTodasTarefas(usuarioId, termo);
}

export async function cadastrarTarefa(
  dados: CriarTarefaDTO,
  usuarioId: string,
) {
  if (dados.inicioPrevisto && dados.fimPrevisto) {
    if (dados.fimPrevisto < dados.inicioPrevisto) {
      throw new Error("A data de fim não pode ser anterior à data de início.");
    }
  }

  if (dados.inicioPrevisto && !dados.fimPrevisto) {
    throw new Error(
      "Tarefas com data de início devem ter uma data de fim prevista.",
    );
  }
  return criarTarefa(dados, usuarioId);
}

export async function atualizarTarefa(
  id: string,
  usuarioId: string,
  dados: AtualizarTarefaDTO,
) {
  const tarefa = await buscarTarefaPorId(id, usuarioId);
  if (!tarefa) {
    throw new Error("Tarefa não encontrada ou não pertence ao usuário.");
  }

  const inicio = dados.inicioPrevisto ?? tarefa.inicioPrevisto;
  const fim = dados.fimPrevisto ?? tarefa.fimPrevisto;
  if (inicio && fim && fim < inicio) {
    throw new Error("A data de fim não pode ser anterior à data de início.");
  }

  if (inicio && !fim) {
    throw new Error(
      "Tarefas com data de início devem ter uma data de fim prevista.",
    );
  }

  const { subtarefas, ...dadosTarefa } = dados;

  const [tarefaAtualizada] = await Promise.all([
    atualizarTarefaRepo(id, usuarioId, dadosTarefa),
    subtarefas !== undefined
      ? sincronizarSubtarefas(id, subtarefas)
      : Promise.resolve(),
  ]);

  return tarefaAtualizada;
}

export async function deletarTarefa(id: string, usuarioId: string) {
  const tarefa = await buscarTarefaPorId(id, usuarioId);
  if (!tarefa) {
    throw new Error("Tarefa não encontrada ou não pertence ao usuário.");
  }
  return deletarTarefaPorId(id, usuarioId);
}

//---Subtarefas---

export async function adicionarSubtarefa(
  tarefaId: string,
  usuarioId: string,
  dados: CriarSubtarefaDTO,
) {
  const tarefa = await buscarTarefaPorId(tarefaId, usuarioId);
  if (!tarefa) throw new Error("Tarefa não encontrada.");

  return criarSubtarefaIndividual(tarefaId, dados);
}

export async function editarSubtarefa(
  id: string,
  usuarioId: string,
  dados: AtualizarSubtarefaDTO,
) {
  const subtarefa = await buscarSubtarefaPorId(id);
  if (!subtarefa) throw new Error("Subtarefa não encontrada.");

  const tarefa = await buscarTarefaPorId(subtarefa.tarefaId, usuarioId);
  if (!tarefa) throw new Error("Acesso não autorizado.");

  return atualizarSubtarefaRepo(id, dados);
}

export async function removerSubtarefa(id: string, usuarioId: string) {
  const subtarefa = await buscarSubtarefaPorId(id);
  if (!subtarefa) throw new Error("Subtarefa não encontrada.");

  const tarefa = await buscarTarefaPorId(subtarefa.tarefaId, usuarioId);
  if (!tarefa) throw new Error("Acesso não autorizado.");

  return deletarSubtarefaRepo(id);
}
