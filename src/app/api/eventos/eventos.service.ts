import { fimDoDia } from "@/app/utils/dates.utils";

import { CriarEventoDTO } from "./eventos.dto";
import {
  atualizarEvento as atualizarEventoRepo,
  buscarEventoPorId,
  buscarTodosEventos,
  criarEvento,
  deletarEventoPorId,
} from "./eventos.repository";

//REGRAS DE NEGOCIO

export async function listarEventos(usuarioId: string, termo?: string) {
  return buscarTodosEventos(usuarioId, termo);
}

export async function cadastrarEvento(
  dados: CriarEventoDTO,
  usuarioId: string,
) {
  const dataFim = dados.dataFim ?? fimDoDia(dados.dataInicio);

  if (dados.dataInicio && dados.dataFim) {
    if (dataFim < dados.dataInicio) {
      throw new Error("A data de fim não pode ser anterior à data de início.");
    }
  }

  if (dados.dataInicio && !dados.dataFim) {
    throw new Error(
      "Eventos com data de início devem ter uma data de fim prevista.",
    );
  }
  return criarEvento(dados, usuarioId);
}

export async function atualizarEvento(
  id: string,
  usuarioId: string,
  dados: Partial<CriarEventoDTO>,
) {
  const evento = await buscarEventoPorId(id, usuarioId);
  if (!evento) {
    throw new Error("Evento não encontrado ou não pertence ao usuário.");
  }

  const inicio = dados.dataInicio ?? evento.dataInicio;
  const fim = dados.dataFim ?? evento.dataFim;
  if (inicio && fim && fim < inicio) {
    throw new Error("A data de fim não pode ser anterior à data de início.");
  }

  if (inicio && !fim) {
    throw new Error(
      "Eventos com data de início devem ter uma data de fim prevista.",
    );
  }

  return atualizarEventoRepo(id, usuarioId, dados);
}

export async function deletarEvento(id: string, usuarioId: string) {
  const evento = await buscarEventoPorId(id, usuarioId);
  if (!evento) {
    throw new Error("Evento não encontrado ou não pertence ao usuário.");
  }
  return deletarEventoPorId(id, usuarioId);
}
