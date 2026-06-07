import { DateTime } from "luxon";

import { validarDatas } from "@/app/utils/dates.utils";
import { calcularStatusPorSubtarefas } from "@/app/utils/tarefa.utils";
import { estaOffline } from "@/lib/modo-offline";
import { prismaLocal } from "@/lib/prisma-local";
import { obterTarefaRepository } from "@/lib/repository-factory";
import { pullDaNuvem } from "@/repositories/sync/sync-engine";

import {
  AtualizarSubtarefaDTO,
  AtualizarTarefaDTO,
  CriarSubtarefaDTO,
  CriarTarefaDTO,
} from "./tarefas.dto";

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

  // Se estiver offline, garantir que o usuário existe no SQLite antes de criar tarefa
  if (estaOffline()) {
    const userExists = await prismaLocal.user.findUnique({
      where: { id: usuarioId },
    });
    if (!userExists) {
      console.log(
        "[cadastrarTarefa] usuário não encontrado no SQLite, fazendo pull inicial",
      );
      await pullDaNuvem(usuarioId);
    }
  }

  const repo = obterTarefaRepository();
  return repo.criar(dados, usuarioId);
}

export async function atualizarTarefa(
  id: string,
  usuarioId: string,
  dados: AtualizarTarefaDTO,
) {
  const repo = obterTarefaRepository();

  const tarefa = await repo.buscarPorId(id, usuarioId);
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
      ? repo.sincronizarSubtarefas(id, subtarefas)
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

  return repo.deletar(id, usuarioId);
}

//---Subtarefas---

export async function adicionarSubtarefa(
  tarefaId: string,
  usuarioId: string,
  dados: CriarSubtarefaDTO,
) {
  const repo = obterTarefaRepository();
  const tarefa = await repo.buscarPorId(tarefaId, usuarioId);
  if (!tarefa) throw new Error("Tarefa não encontrada.");

  return repo.criarSubtarefaIndividual(tarefaId, dados);
}

export async function editarSubtarefa(
  id: string,
  usuarioId: string,
  dados: AtualizarSubtarefaDTO,
) {
  const repo = obterTarefaRepository();
  const subtarefa = await repo.buscarSubtarefaPorId(id);
  if (!subtarefa) throw new Error("Subtarefa não encontrada.");

  const tarefa = await repo.buscarPorId(subtarefa.tarefaId, usuarioId);
  if (!tarefa) throw new Error("Acesso não autorizado.");

  const subtarefaAtualizada = await repo.atualizarSubtarefa(id, dados);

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

    await repo.atualizar(tarefa.id, usuarioId, {
      status: novoStatus,
      estaConcluida,
      concluidaEm: estaConcluida ? new Date() : null,
    });
  }

  return subtarefaAtualizada;
}

export async function removerSubtarefa(id: string, usuarioId: string) {
  const repo = obterTarefaRepository();
  const subtarefa = await repo.buscarSubtarefaPorId(id);
  if (!subtarefa) throw new Error("Subtarefa não encontrada.");

  const tarefa = await repo.buscarPorId(subtarefa.tarefaId, usuarioId);
  if (!tarefa) throw new Error("Acesso não autorizado.");

  return repo.deletarSubtarefa(id);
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

  return repo.atualizar(id, usuarioId, {
    status: "CONCLUIDA",
    estaConcluida: true,
    concluidaEm: new Date(),
  });
}

/**
 * Lista tarefas para uma data específica interpretada no timezone do cliente.
 *
 * @param usuarioId - id do usuário
 * @param dateStr - 'YYYY-MM-DD' (se undefined, usa today no timezone do cliente)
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
  const targetDate =
    dateStr ??
    DateTime.now().setZone(zone).toISODate() ??
    DateTime.now().setZone(zone).toFormat("yyyy-MM-dd"); // ex: '2026-04-11'

  // criar inicio e fim do dia no timezone do cliente e converter para UTC
  const start = DateTime.fromISO(targetDate, { zone }).startOf("day").toUTC();
  const end = DateTime.fromISO(targetDate, { zone }).endOf("day").toUTC();

  const startUtc = start.toJSDate();
  const endUtc = end.toJSDate();

  const repo = obterTarefaRepository();
  return repo.listarPorData(usuarioId, startUtc, endUtc, termo, page, limit);
}

export async function listarTarefasPorIntervalo(
  usuarioId: string,
  startStr: string,
  endStr: string,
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

  try {
    Intl.DateTimeFormat(undefined, { timeZone: zone });
  } catch (err) {
    throw new Error("Timezone inválido");
  }

  // startStr e endStr são strings YYYY-MM-DD
  const start = DateTime.fromISO(startStr, { zone }).startOf("day").toUTC();
  const end = DateTime.fromISO(endStr, { zone }).endOf("day").toUTC();

  const startUtc = start.toJSDate();
  const endUtc = end.toJSDate();

  const repo = obterTarefaRepository();
  return repo.listarPorIntervaloCriacao(usuarioId, startUtc, endUtc, termo, page, limit);
}
