import { fimDoDia } from "@/app/utils/dates.utils";
import { estaOffline } from "@/lib/modo-offline";
import { prismaLocal } from "@/lib/prisma-local";
import { obterEventoRepository } from "@/lib/repository-factory";
import { pullDaNuvem } from "@/repositories/sync/sync-engine";
import { DateTime } from "luxon";

import { CriarEventoDTO } from "./eventos.dto";

//REGRAS DE NEGOCIO

export async function listarEventos(usuarioId: string, termo?: string) {
  const repo = obterEventoRepository();
  return repo.buscarTodos(usuarioId, termo);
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

  // Se estiver offline, garantir que o usuário existe no SQLite antes de criar evento
  if (estaOffline()) {
    const userExists = await prismaLocal.user.findUnique({
      where: { id: usuarioId },
    });
    if (!userExists) {
      console.log(
        "[cadastrarEvento] usuário não encontrado no SQLite, fazendo pull inicial",
      );
      await pullDaNuvem(usuarioId);
    }
  }

  const repo = obterEventoRepository();
  return repo.criar(dados, usuarioId);
}

export async function atualizarEvento(
  id: string,
  usuarioId: string,
  dados: Partial<CriarEventoDTO>,
) {
  const repo = obterEventoRepository();
  const evento = await repo.buscarPorId(id, usuarioId);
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

  return repo.atualizar(id, usuarioId, dados);
}

export async function buscarEventoPorId(id: string, usuarioId: string) {
  const repo = obterEventoRepository();
  return repo.buscarPorId(id, usuarioId);
}

export async function deletarEvento(id: string, usuarioId: string) {
  const repo = obterEventoRepository();
  const evento = await repo.buscarPorId(id, usuarioId);
  if (!evento) {
    throw new Error("Evento não encontrado ou não pertence ao usuário.");
  }
  return repo.deletar(id, usuarioId);
}

/**
 * Lista eventos para uma data específica interpretada no timezone do cliente.
 *
 * @param usuarioId - id do usuário
 * @param dateStr - 'YYYY-MM-DD' (se undefined, usa today no timezone do cliente)
 * @param tz - IANA timezone (ex.: 'America/Sao_Paulo') — se undefined, usa Intl resolved zone
 * @param termo - filtro de texto
 * @param page - paginação
 * @param limit - limite
 */
export async function listarEventosPorData(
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

  const repo = obterEventoRepository();
  return repo.listarPorData(usuarioId, startUtc, endUtc, termo, page, limit);
}
