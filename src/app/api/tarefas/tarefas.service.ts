import { DateTime } from "luxon";

import { validarDatas } from "@/app/utils/dates.utils";
import { calcularStatusPorSubtarefas } from "@/app/utils/tarefa.utils";
import { obterTarefaRepository } from "@/lib/repository-factory";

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
  //buscarTarefasAtrasadas,
  //buscarTarefasFlutuantes,
  //buscarTodasTarefas,
  criarSubtarefaIndividual,
  //criarTarefa,
  deletarSubtarefa as deletarSubtarefaRepo,
  deletarTarefaPorId,
  listarTarefasPorData as listarTarefasPorDataRepo,
  sincronizarSubtarefas,
} from "./tarefas.repository";
//REGRAS DE NEGOCIO

console.log(
  "[service] carregado. modo offline:",
  process.env.NEXT_PUBLIC_MODO_OFFLINE,
);

export async function listarTarefas(usuarioId: string, termo?: string) {
  const repo = obterTarefaRepository();
  return repo.buscarTodas(usuarioId, termo);
}

export async function listarTarefasFlutuantes(usuarioId: string) {
  const repo = obterTarefaRepository();
  return repo.buscarFlutuantes(usuarioId);
}

export async function listarTarefasAtrasadas(usuarioId: string) {
  const repo = obterTarefaRepository();
  return repo.buscarAtrasadas(usuarioId);
}

export async function cadastrarTarefa(
  dados: CriarTarefaDTO,
  usuarioId: string,
) {
  console.log("[cadastrarTarefa] chamado");
  validarDatas(dados.inicioPrevisto, dados.fimPrevisto);

  const repo = obterTarefaRepository();
  return repo.criar(dados, usuarioId);
}

export async function atualizarTarefa(
  id: string,
  usuarioId: string,
  dados: AtualizarTarefaDTO,
) {
  const repo = obterTarefaRepository();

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
    repo.atualizar(id, usuarioId, dadosTarefa),
    subtarefas !== undefined
      ? sincronizarSubtarefas(id, subtarefas)
      : Promise.resolve(),
  ]);

  return tarefaAtualizada;
}

export async function deletarTarefa(id: string, usuarioId: string) {
  const repo = obterTarefaRepository();
  const tarefa = await repo.buscarPorId(id, usuarioId);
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

  const subtarefaAtualizada = await atualizarSubtarefaRepo(id, dados);

  //Se o campo estaConcluida foi alterado, recalcula o status da tarefa pai automaticamente
  if (dados.estaConcluida !== undefined) {
    const subtarefasAtualizadas = tarefa.subtarefas.map((s) =>
      s.id === id ? { ...s, estaConcluida: dados.estaConcluida! } : s,
    );

    const novoStatus = calcularStatusPorSubtarefas(
      subtarefasAtualizadas,
      tarefa.status as "PENDENTE" | "EM_ANDAMENTO" | "CONCLUIDA",
    );

    const estaConcluida = novoStatus === "CONCLUIDA";

    await atualizarTarefaRepo(tarefa.id, usuarioId, {
      status: novoStatus,
      estaConcluida,
      concluidaEm: estaConcluida ? new Date() : null,
    });
  }

  return subtarefaAtualizada;
}

export async function removerSubtarefa(id: string, usuarioId: string) {
  const subtarefa = await buscarSubtarefaPorId(id);
  if (!subtarefa) throw new Error("Subtarefa não encontrada.");

  const tarefa = await buscarTarefaPorId(subtarefa.tarefaId, usuarioId);
  if (!tarefa) throw new Error("Acesso não autorizado.");

  return deletarSubtarefaRepo(id);
}

export async function concluirTarefa(id: string, usuarioId: string) {
  const repo = obterTarefaRepository();
  const tarefa = await repo.buscarPorId(id, usuarioId);
  if (!tarefa) throw new Error("Tarefa não encontrada.");

  //Se tem subtarefas, todas precisam estar concluídas
  if (tarefa.subtarefas.length > 0) {
    const pendentes = tarefa.subtarefas.filter((s) => !s.estaConcluida);
    if (pendentes.length > 0) {
      throw new Error(
        `Ainda há ${pendentes.length} subtarefa(s) pendente(s). Conclua todas antes de finalizar a tarefa.`,
      );
    }
  }

  return atualizarTarefaRepo(id, usuarioId, {
    status: "CONCLUIDA",
    estaConcluida: true,
    concluidaEm: new Date(),
  });
}

/**
 * Lista tarefas para uma data específica interpretada no timezone do cliente.
 *
 * @param usuarioId - id do usuário
 * @param dateStr - 'YYYY-MM-DD' (se undefined, usa today no timezone fornecido)
 * @param tz - IANA timezone (ex.: 'America/Sao_Paulo') — se undefined, usa Intl resolved zone
 * @param termo - filtro de texto
 * @param page - paginação
 * @param limit - limite
 */
export async function listarTarefasPorData(
  usuarioId: string,
  dateStr?: string,
  tz?: string,
  termo?: string,
  page = 1,
  limit = 100,
) {
  const zone =
    tz ??
    (typeof Intl !== "undefined"
      ? Intl.DateTimeFormat().resolvedOptions().timeZone
      : "UTC");

  // validação básica do zone — Intl lançará se inválido quando usado abaixo
  try {
    Intl.DateTimeFormat(undefined, { timeZone: zone });
  } catch (err) {
    throw new Error("Timezone inválido");
  }

  // data alvo (string ISO yyyy-MM-dd) — se não passada, pega hoje no timezone do cliente
  const targetDate = dateStr ?? DateTime.now().setZone(zone).toISODate(); // ex: '2026-04-11'

  // criar inicio e fim do dia no timezone do cliente e converter para UTC
  const start = DateTime.fromISO(targetDate, { zone }).startOf("day").toUTC();
  const end = DateTime.fromISO(targetDate, { zone }).endOf("day").toUTC();

  const startUtc = start.toJSDate();
  const endUtc = end.toJSDate();

  return listarTarefasPorDataRepo(
    usuarioId,
    startUtc,
    endUtc,
    termo,
    page,
    limit,
  );
}
