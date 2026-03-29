import { CriarTarefaDTO } from "./tarefas.dto";
import {
  atualizarTarefa as atualizarTarefaRepo,
  buscarTarefaPorId,
  buscarTodasTarefas,
  criarTarefa,
  deletarTarefaPorId,
} from "./tarefas.repository";

//REGRAS DE NEGOCIO

export async function listarTarefas(usuarioId: string) {
  return buscarTodasTarefas(usuarioId);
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
  dados: Partial<CriarTarefaDTO>,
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

  return atualizarTarefaRepo(id, usuarioId, dados);
}

export async function deletarTarefa(id: string, usuarioId: string) {
  const tarefa = await buscarTarefaPorId(id, usuarioId);
  if (!tarefa) {
    throw new Error("Tarefa não encontrada ou não pertence ao usuário.");
  }
  return deletarTarefaPorId(id, usuarioId);
}
