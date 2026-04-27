// api/calendar/calendar.service.ts
import { DateTime } from "luxon";
import {
  buscarItensPorIntervalo as repoBuscarItensPorIntervalo,
  aplicarBulkUpdate as repoAplicarBulkUpdate,
} from "./calendar.repository";

/**
 * Lista itens (tarefas + eventos) no intervalo.
 * - startUtcISO / endUtcISO expected as UTC ISO strings (e.g. '2026-04-01T00:00:00Z')
 */
export async function listarItensPorIntervalo(
  usuarioId: string,
  startUtcISO: string,
  endUtcISO: string,
  opts?: { q?: string; page?: number; limit?: number },
) {
  // basic validation
  const s = DateTime.fromISO(startUtcISO, { zone: "utc" });
  const e = DateTime.fromISO(endUtcISO, { zone: "utc" });
  if (!s.isValid || !e.isValid) throw new Error("Invalid start/end ISO");
  const result = await repoBuscarItensPorIntervalo(usuarioId, startUtcISO, endUtcISO, opts);
  // repo returns { items, total, page, limit }
  return result;
}

/**
 * Aplica bulk-move ou atualizações em lote.
 * Payload expected:
 * {
 *   moved: [{ id, type? }],
 *   deltaDays?: number,
 *   newStarts?: [{ id, newStart, newEnd?, type? }]
 * }
 */
export async function aplicarBulkMove(usuarioId: string, payload: any) {
  // minimal validation of payload
  if (!payload || (!Array.isArray(payload.moved) && !Array.isArray(payload.newStarts))) {
    throw new Error("Payload inválido");
  }

  // normalize ISO datetimes for newStarts if present
  if (Array.isArray(payload.newStarts)) {
    for (const ns of payload.newStarts) {
      if (ns.newStart) {
        const s = DateTime.fromISO(ns.newStart, { zone: "utc" });
        if (!s.isValid) throw new Error(`newStart inválido para id ${ns.id}`);
        ns.newStart = s.toISO();
      }
      if (ns.newEnd !== undefined && ns.newEnd !== null) {
        const e = DateTime.fromISO(ns.newEnd, { zone: "utc" });
        if (!e.isValid) throw new Error(`newEnd inválido para id ${ns.id}`);
        ns.newEnd = e.toISO();
      }
    }
  }

  const result = await repoAplicarBulkUpdate(usuarioId, payload);
  return result;
}