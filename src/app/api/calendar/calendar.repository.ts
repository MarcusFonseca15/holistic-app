// api/calendar/calendar.repository.ts
import { prisma } from "@/lib/prisma";
import { DateTime } from "luxon";

// reuse existing repos for tarefas
import { listarTarefasPorData as listarTarefasPorDataRepo } from "../tarefas/tarefas.repository";
import { atualizarTarefa as atualizarTarefaRepo } from "../tarefas/tarefas.repository";

// reuse existing repos for eventos (update)
import { atualizarEvento as atualizarEventoRepo } from "../eventos/eventos.repository";

/**
 * Buscar eventos no intervalo [startUtc, endUtc] para um usuário.
 * Retorna objetos Evento do prisma (raw).
 */
export async function buscarEventosPorIntervalo(
  usuarioId: string,
  startUtc: Date,
  endUtc: Date,
  termo?: string,
  page = 1,
  limit = 100,
) {
  const take = Math.min(limit, 1000);
  const skip = (Math.max(page, 1) - 1) * take;

  const where: any = {
    usuarioId,
    ...(termo && termo.trim()
      ? {
          OR: [
            { titulo: { contains: termo, mode: "insensitive" } },
            { descricao: { contains: termo, mode: "insensitive" } },
          ],
        }
      : {}),
    // intersection logic: event.dataInicio <= endUtc && (event.dataFim >= startUtc OR dataFim is null but dataInicio between start/end)
    AND: [
      {
        OR: [
          {
            // has dataInicio & dataFim: intervals intersect
            AND: [{ dataInicio: { lte: endUtc } }, { dataFim: { gte: startUtc } }],
          },
          {
            // only dataInicio: dataInicio in range
            AND: [{ dataInicio: { gte: startUtc, lte: endUtc } }, { dataFim: null }],
          },
          {
            // fallback: created within the range
            AND: [{ dataInicio: null }, { criadoEm: { gte: startUtc, lte: endUtc } }],
          },
        ],
      },
    ],
  };

  const [eventos, total] = await Promise.all([
    prisma.evento.findMany({
      where,
      orderBy: [{ dataInicio: "asc" }],
      take,
      skip,
    }),
    prisma.evento.count({ where }),
  ]);

  return { eventos, total, page: Math.max(page, 1), limit: take };
}

/**
 * Buscar itens (tarefas + eventos) no intervalo, normalizando a saída para o contrato do calendário.
 * - startUtcISO / endUtcISO: ISO strings in UTC (e.g. '2026-04-01T00:00:00Z')
 */
export async function buscarItensPorIntervalo(
  usuarioId: string,
  startUtcISO: string,
  endUtcISO: string,
  opts?: { q?: string; page?: number; limit?: number },
) {
  const q = opts?.q ?? undefined;
  const page = opts?.page ?? 1;
  const limit = opts?.limit ?? 100;

  const startUtc = DateTime.fromISO(startUtcISO, { zone: "utc" });
  const endUtc = DateTime.fromISO(endUtcISO, { zone: "utc" });

  if (!startUtc.isValid || !endUtc.isValid) {
    throw new Error("Invalid start/end ISO");
  }

  // reuse listarTarefasPorDataRepo which accepts (usuarioId, startUtc: Date, endUtc: Date, termo?, page?, limit?)
  const tarefasPromise = listarTarefasPorDataRepo(usuarioId, startUtc.toJSDate(), endUtc.toJSDate(), q, page, limit);

  // events query implemented above
  const eventosPromise = buscarEventosPorIntervalo(usuarioId, startUtc.toJSDate(), endUtc.toJSDate(), q, page, limit);

  const [tarefasResult, eventosResult] = await Promise.all([tarefasPromise, eventosPromise]);

  const tarefas = tarefasResult.tarefas ?? tarefasResult; // adapt if repo returns different shape
  const eventos = eventosResult.eventos ?? eventosResult;

  // Normalization helpers
  const normalizeAllDay = (startDate: Date | null | undefined, endDate: Date | null | undefined) => {
    if (!startDate || !endDate) return false;
    const s = DateTime.fromJSDate(startDate).toUTC();
    const e = DateTime.fromJSDate(endDate).toUTC();
    // allDay true if start time 00:00:00 and end time 23:59:59 (exact)
    return (
      s.hour === 0 &&
      s.minute === 0 &&
      s.second === 0 &&
      e.hour === 23 &&
      e.minute === 59 &&
      e.second === 59
    );
  };

  const normalizedTarefas = (tarefas || []).map((t: any) => {
    const start = t.inicioPrevisto ? DateTime.fromJSDate(t.inicioPrevisto).toUTC().toISO() : null;
    const end = t.fimPrevisto ? DateTime.fromJSDate(t.fimPrevisto).toUTC().toISO() : null;
    return {
      id: String(t.id),
      sourceId: String(t.id),
      masterId: null,
      type: "task" as const,
      title: t.titulo,
      start,
      end,
      allDay: normalizeAllDay(t.inicioPrevisto, t.fimPrevisto),
      color: null,
      extended: t,
    };
  });

  const normalizedEventos = (eventos || []).map((ev: any) => {
    const start = ev.dataInicio ? DateTime.fromJSDate(ev.dataInicio).toUTC().toISO() : null;
    const end = ev.dataFim ? DateTime.fromJSDate(ev.dataFim).toUTC().toISO() : null;
    return {
      id: String(ev.id),
      sourceId: String(ev.id),
      masterId: null,
      type: "event" as const,
      title: ev.titulo,
      start,
      end,
      allDay: normalizeAllDay(ev.dataInicio, ev.dataFim),
      color: null,
      extended: ev,
    };
  });

  // Combine and sort by start date asc (nulls at end)
  const combined = [...normalizedTarefas, ...normalizedEventos].sort((a, b) => {
    if (!a.start && !b.start) return 0;
    if (!a.start) return 1;
    if (!b.start) return -1;
    return DateTime.fromISO(a.start).toMillis() - DateTime.fromISO(b.start).toMillis();
  });

  const total = (tarefasResult.total ?? tarefasResult.length ?? normalizedTarefas.length) + (eventosResult.total ?? eventosResult.length ?? normalizedEventos.length);

  return { items: combined, total, page, limit };
}

/**
 * Aplicar bulk updates (move) dentro de uma transação.
 * - payload: { newStarts?: [{ id, newStart, newEnd? , type? }], deltaDays?: number, moved?: [{ id, type? }] }
 *
 * Rules:
 * - frontend SHOULD provide type ('task'|'event') for each id; if not, repository will try to update task first then event.
 * - Will validate basic constraints (end >= start; tasks concluded cannot be moved).
 */
export async function aplicarBulkUpdate(usuarioId: string, payload: any) {
  const newStarts: Array<{ id: string; newStart?: string; newEnd?: string; type?: "task" | "event" }> = Array.isArray(payload.newStarts) ? payload.newStarts : [];
  const moved: Array<{ id: string; type?: "task" | "event" }> = Array.isArray(payload.moved) ? payload.moved : [];
  const deltaDays: number | undefined = typeof payload.deltaDays === "number" ? payload.deltaDays : undefined;

  const updated: any[] = [];
  const failed: any[] = [];

  // Run transaction directly on prisma
  return await prisma.$transaction(async (tx) => {
    // helper to attempt update a task using transactional client
    const tryUpdateTask = async (id: string, data: any) => {
      try {
        const tarefa = await tx.tarefa.findUnique({ where: { id } });
        if (!tarefa) throw new Error("Tarefa não encontrada");
        if (tarefa.usuarioId !== usuarioId) throw new Error("Acesso negado");
        if (tarefa.estaConcluida) throw new Error("Tarefa concluída não pode ser movida");

        const updatePayload: any = {};
        if (data.newStart) updatePayload.inicioPrevisto = DateTime.fromISO(data.newStart, { zone: "utc" }).toJSDate();
        if (data.newEnd !== undefined) updatePayload.fimPrevisto = data.newEnd ? DateTime.fromISO(data.newEnd, { zone: "utc" }).toJSDate() : null;
        console.log("######################", data.newStart);
        console.log(data.newEnd);

        const updatedTarefa = await tx.tarefa.update({
          where: { id },
          data: updatePayload,
        });

        return { ok: true, item: updatedTarefa };
      } catch (err: any) {
        return { ok: false, reason: err?.message ?? String(err) };
      }
    };

    // helper to attempt update an event using transactional client
    const tryUpdateEvent = async (id: string, data: any) => {
      try {
        const evento = await tx.evento.findUnique({ where: { id } });
        if (!evento) throw new Error("Evento não encontrado");
        if (evento.usuarioId !== usuarioId) throw new Error("Acesso negado");

        const updatePayload: any = {};
        if (data.newStart) updatePayload.dataInicio = DateTime.fromISO(data.newStart, { zone: "utc" }).toJSDate();
        if (data.newEnd !== undefined) updatePayload.dataFim = data.newEnd ? DateTime.fromISO(data.newEnd, { zone: "utc" }).toJSDate() : null;

        console.log(data.newStart);
        console.log(data.newEnd);
        const updatedEvento = await tx.evento.update({
          where: { id },
          data: updatePayload,
        });

        return { ok: true, item: updatedEvento };
      } catch (err: any) {
        return { ok: false, reason: err?.message ?? String(err) };
      }
    };

    // Process explicit newStarts first
    for (const ns of newStarts) {
      const id = ns.id;
      const type = ns.type as "task" | "event" | undefined;
      if (ns.newStart && ns.newEnd) {
        const s = DateTime.fromISO(ns.newStart, { zone: "utc" });
        const e = DateTime.fromISO(ns.newEnd, { zone: "utc" });
        if (!s.isValid || !e.isValid || e < s) {
          failed.push({ id, reason: "newStart/newEnd inválidos ou fim anterior ao início" });
          continue;
        }
      }
      let res;
      if (type === "task") {
        res = await tryUpdateTask(id, ns);
      } else if (type === "event") {
        res = await tryUpdateEvent(id, ns);
      } else {
        res = await tryUpdateTask(id, ns);
        if (!res.ok) {
          const res2 = await tryUpdateEvent(id, ns);
          res = res2.ok ? res2 : res;
        }
      }
      if (res.ok) {
        updated.push({ id, item: res.item });
      } else {
        failed.push({ id, reason: res.reason });
      }
    }

    // If newStarts not provided but deltaDays + moved provided -> shift items
    if (newStarts.length === 0 && typeof deltaDays === "number" && moved.length > 0) {
      for (const m of moved) {
        const id = m.id;
        const type = m.type as "task" | "event" | undefined;

        if (type === "task") {
          const tarefa = await tx.tarefa.findUnique({ where: { id } });
          if (!tarefa) {
            failed.push({ id, reason: "Tarefa não encontrada" });
            continue;
          }
          if (tarefa.usuarioId !== usuarioId) {
            failed.push({ id, reason: "Acesso negado" });
            continue;
          }
          if (tarefa.estaConcluida) {
            failed.push({ id, reason: "Tarefa concluída não pode ser movida" });
            continue;
          }
          const s = tarefa.inicioPrevisto ? DateTime.fromJSDate(tarefa.inicioPrevisto).plus({ days: deltaDays }).toUTC().toJSDate() : null;
          const e = tarefa.fimPrevisto ? DateTime.fromJSDate(tarefa.fimPrevisto).plus({ days: deltaDays }).toUTC().toJSDate() : null;
          try {
            const updatedTarefa = await tx.tarefa.update({ where: { id }, data: { inicioPrevisto: s, fimPrevisto: e } });
            updated.push({ id, item: updatedTarefa });
          } catch (err: any) {
            failed.push({ id, reason: err?.message ?? String(err) });
          }
        } else if (type === "event") {
          const evento = await tx.evento.findUnique({ where: { id } });
          if (!evento) {
            failed.push({ id, reason: "Evento não encontrado" });
            continue;
          }
          if (evento.usuarioId !== usuarioId) {
            failed.push({ id, reason: "Acesso negado" });
            continue;
          }
          const s = evento.dataInicio ? DateTime.fromJSDate(evento.dataInicio).plus({ days: deltaDays }).toUTC().toJSDate() : null;
          const e = evento.dataFim ? DateTime.fromJSDate(evento.dataFim).plus({ days: deltaDays }).toUTC().toJSDate() : null;
          try {
            const updatedEvento = await tx.evento.update({ where: { id }, data: { dataInicio: s, dataFim: e } });
            updated.push({ id, item: updatedEvento });
          } catch (err: any) {
            failed.push({ id, reason: err?.message ?? String(err) });
          }
        } else {
          // try task then event
          const tarefa = await tx.tarefa.findUnique({ where: { id } });
          if (tarefa) {
            if (tarefa.usuarioId !== usuarioId) {
              failed.push({ id, reason: "Acesso negado" });
              continue;
            }
            if (tarefa.estaConcluida) {
              failed.push({ id, reason: "Tarefa concluída não pode ser movida" });
              continue;
            }
            const s = tarefa.inicioPrevisto ? DateTime.fromJSDate(tarefa.inicioPrevisto).plus({ days: deltaDays }).toUTC().toJSDate() : null;
            const e = tarefa.fimPrevisto ? DateTime.fromJSDate(tarefa.fimPrevisto).plus({ days: deltaDays }).toUTC().toJSDate() : null;
            try {
              const updatedTarefa = await tx.tarefa.update({ where: { id }, data: { inicioPrevisto: s, fimPrevisto: e } });
              updated.push({ id, item: updatedTarefa });
              continue;
            } catch (err: any) {
              failed.push({ id, reason: err?.message ?? String(err) });
              continue;
            }
          }
          const evento = await tx.evento.findUnique({ where: { id } });
          if (evento) {
            if (evento.usuarioId !== usuarioId) {
              failed.push({ id, reason: "Acesso negado" });
              continue;
            }
            const s = evento.dataInicio ? DateTime.fromJSDate(evento.dataInicio).plus({ days: deltaDays }).toUTC().toJSDate() : null;
            const e = evento.dataFim ? DateTime.fromJSDate(evento.dataFim).plus({ days: deltaDays }).toUTC().toJSDate() : null;
            try {
              const updatedEvento = await tx.evento.update({ where: { id }, data: { dataInicio: s, dataFim: e } });
              updated.push({ id, item: updatedEvento });
              continue;
            } catch (err: any) {
              failed.push({ id, reason: err?.message ?? String(err) });
              continue;
            }
          }
          failed.push({ id, reason: "Item não encontrado" });
        }
      }
    }

    return { updated, failed };
  });
}