import { CriarTarefaDTO } from "./tarefas.dto";
import { buscarTodasTarefas, criarTarefa } from "./tarefas.repository";

//REGRAS DE NEGOCIO

export async function listarTarefas(usuarioId: string) {
  return buscarTodasTarefas(usuarioId);
}

export async function cadastrarTarefa(
  dados: CriarTarefaDTO,
  usuarioId: string,
) {
  if (dados.eRotina && !dados.frequencia) {
    throw new Error("Tarefa de rotina exige uma frequência definida.");
  }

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
