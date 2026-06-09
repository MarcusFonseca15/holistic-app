"use client";

import { DateTime } from "luxon";
import { useCallback, useEffect, useRef, useState } from "react";

import ActionBarClient from "@/app/components/ActionBarClient/ActionBarClient";
import CalendarMonthView, {
  CalendarItem,
} from "@/app/components/CalendarMonthView/CalendarMonthView";
import Greeting from "@/app/components/Greetings/Greetings";
import VerticalMenu from "@/app/components/VerticalMenu/VerticalMenu";
import DayModal from "@/app/components/DayModal/DayModal";
import TaskFormWrapper from "@/app/components/TaskFormWrapper/TaskFormWrapper";
import EventFormWrapper from "@/app/components/EventFormWrapper/EventFormWrapper";
import { Tarefa, Evento } from "@/types/dayModal";

import styles from "./calendar.module.scss";

/* --------------------------------------------------------------------------
 * Helpers de data (Luxon)
 * -------------------------------------------------------------------------- */

/**
 * Considera "all day" se:
 * - start = 00:00:00
 * - end   = 23:59:59 (mesmo dia ou não)
 */
function isAllDayByConvention(startIso?: string | null, endIso?: string | null) {
  if (!startIso || !endIso) return false;

  const s = DateTime.fromISO(startIso, { zone: "utc" });
  const e = DateTime.fromISO(endIso, { zone: "utc" });

  return (
    s.isValid &&
    e.isValid &&
    s.hour === 0 &&
    s.minute === 0 &&
    s.second === 0 &&
    e.hour === 23 &&
    e.minute === 59 &&
    e.second === 59
  );
}

/**
 * Troca apenas a data, preservando hora/minuto/segundo do ISO original.
 */
function setDateKeepTime(originalIso: string, targetDateIso: string) {
  const orig = DateTime.fromISO(originalIso, { zone: "utc" });
  const target = DateTime.fromISO(targetDateIso, { zone: "utc" });

  if (!orig.isValid || !target.isValid) return null;

  const out = orig.set({
    year: target.year,
    month: target.month,
    day: target.day,
  });

  return out.toUTC().toISO();
}

/**
 * Gera um intervalo allDay (inclusivo) para uma data alvo.
 */
function allDayForTarget(targetDateIso: string) {
  const target = DateTime.fromISO(targetDateIso, { zone: "utc" });
  if (!target.isValid) return { newStart: null, newEnd: null };

  return {
    newStart: target.startOf("day").toUTC().toISO(),
    newEnd: target.endOf("day").toUTC().toISO(),
  };
}

/**
 * A partir de um item e uma nova data alvo, calcula novos start/end,
 * respeitando:
 * - eventos allDay (mantém span em dias)
 * - eventos com horário (mantém duração)
 */
function buildNewStartNewEnd(item: CalendarItem, targetDateIso: string) {
  const allDay = !!item.allDay || isAllDayByConvention(item.start, item.end ?? undefined);

  if (allDay) {
    if (item.start && item.end) {
      const origStart = DateTime.fromISO(item.start, { zone: "utc" }).startOf("day");
      const origEnd = DateTime.fromISO(item.end, { zone: "utc" }).startOf("day");
      const daysSpan = Math.round(origEnd.diff(origStart, "days").days);

      const newStartDt = DateTime.fromISO(targetDateIso, { zone: "utc" }).startOf("day");
      const newEndDt = newStartDt.plus({ days: daysSpan }).endOf("day");

      return {
        newStart: newStartDt.toUTC().toISO(),
        newEnd: newEndDt.toUTC().toISO(),
      };
    }

    // Não tinha start/end válidos → cria allDay só para o dia alvo
    return allDayForTarget(targetDateIso);
  }

  // Evento com horário
  const newStart = item.start ? setDateKeepTime(item.start, targetDateIso) : null;

  let newEnd: string | undefined = undefined;

  if (item.end) {
    const origStart = DateTime.fromISO(item.start, { zone: "utc" });
    const origEnd = DateTime.fromISO(item.end, { zone: "utc" });

    if (origStart.isValid && origEnd.isValid) {
      const durationMs = origEnd.diff(origStart).as("milliseconds");

      if (newStart) {
        const newStartDt = DateTime.fromISO(newStart, { zone: "utc" });
        newEnd = newStartDt.plus({ milliseconds: durationMs }).toUTC().toISO() ?? undefined;
      }
    } else {
      // fallback: só reseta a data do end
      newEnd = setDateKeepTime(item.end, targetDateIso) ?? undefined;
    }
  }

  return { newStart, newEnd };
}

/* --------------------------------------------------------------------------
 * Tipo interno de override otimista
 * -------------------------------------------------------------------------- */

type PendingOverride = {
  start?: string;
  end?: string;
  expiresAt: number;
};

/* --------------------------------------------------------------------------
 * Componente Calendar
 * -------------------------------------------------------------------------- */

type CalendarProps = {
  nomeUsuario: string | null;
  initialDate: string;
  zone: string;
};

export default function Calendar({ nomeUsuario, initialDate, zone }: CalendarProps) {
  // Período visível atual (ISO UTC)
  const [currentRange, setCurrentRange] = useState<{ start?: string; end?: string }>({});
  const currentRangeRef = useRef<{ start?: string; end?: string }>({});

  // Eventos do calendário
  const [items, setItems] = useState<CalendarItem[]>([]);

  // Overrides otimistas: Map<id, PendingOverride>
  const pendingOverridesRef = useRef<Map<string, PendingOverride>>(new Map());

  // Estado do modal de dia
  const [dayModalState, setDayModalState] = useState<{
    isOpen: boolean;
    date: string;
  }>({
    isOpen: false,
    date: initialDate,
  });

  // Estado do modal de edição
  const [editModalState, setEditModalState] = useState<{
    isOpen: boolean;
    type: "tarefa" | "evento" | null;
    item: any;
  }>({
    isOpen: false,
    type: null,
    item: null,
  });

  /* ------------------------------------------------------------------------
   * Helpers de overrides
   * ------------------------------------------------------------------------ */

  const addPendingOverride = useCallback(
    (id: string, start?: string, end?: string, ttlMs = 10_000) => {
      const expiresAt = Date.now() + ttlMs;
      pendingOverridesRef.current.set(id, { start, end, expiresAt });
    },
    [],
  );

  const cleanupExpiredOverrides = useCallback(() => {
    const now = Date.now();
    const map = pendingOverridesRef.current;

    for (const [id, ov] of map.entries()) {
      if (ov.expiresAt <= now) {
        map.delete(id);
      }
    }
  }, []);

  const applyOverridesTo = useCallback((baseItems: CalendarItem[]) => {
    const now = Date.now();
    const map = pendingOverridesRef.current;

    return baseItems.map((it) => {
      const ov = map.get(it.id);
      if (ov && ov.expiresAt > now) {
        return {
          ...it,
          start: ov.start ?? it.start,
          end: ov.end ?? it.end,
        };
      }
      return it;
    });
  }, []);

  /* ------------------------------------------------------------------------
   * Fetch de eventos por range
   * ------------------------------------------------------------------------ */

  const loadEventsForRange = useCallback(
    async (startIso: string, endIso: string) => {
      try {
        setCurrentRange({ start: startIso, end: endIso });
        currentRangeRef.current = { start: startIso, end: endIso };

        const params = new URLSearchParams({
          start: startIso,
          end: endIso,
          tz: zone ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
        });

        const res = await fetch(`/api/calendar/events?${params.toString()}`, {
          method: "GET",
          credentials: "include",
          headers: { Accept: "application/json" },
        });

        if (!res.ok) {
          console.error("Erro ao buscar eventos:", await res.text());
          return;
        }

        const json = await res.json();
        const data: any[] = json.data ?? [];

        // Normaliza itens vindos do servidor
        const mappedFromServer: CalendarItem[] = data.map((it: any) => {
          const rawEnd =
            typeof it.end === "string" && it.end.trim() === "" ? undefined : it.end;

          return {
            id: String(it.id),
            type: it.type === "event" ? "event" : "task",
            title: it.title ?? "",
            start: it.start,
            end: rawEnd,
            allDay: !!it.allDay,
            masterId: it.masterId ?? null,
          };
        });

        // Aplica reuse de referência + reaproveita overrides
        setItems((prevItems) => {
          const prevMap = new Map(prevItems.map((i) => [i.id, i]));

          // 1) Reutilizar referências antigas quando dados não mudaram
          const nextItems: CalendarItem[] = mappedFromServer.map((srv) => {
            const prev = prevMap.get(srv.id);

            if (
              prev &&
              prev.start === srv.start &&
              (prev.end ?? undefined) === (srv.end ?? undefined) &&
              prev.title === srv.title &&
              prev.allDay === srv.allDay
            ) {
              return prev; // reaproveita objeto e reduz flicker
            }

            // preserva campos extras do antigo, se existirem
            return { ...(prev ?? {}), ...srv };
          });

          // 2) Garante que itens com override pendente que sumiram do servidor
          // ainda apareçam (por ex, latência / filtros / etc.)
          const overrides = Array.from(pendingOverridesRef.current.entries());

          for (const [id, ov] of overrides) {
            const existsInNext = nextItems.find((it) => it.id === id);
            if (!existsInNext) {
              const prev = prevMap.get(id);

              if (prev) {
                nextItems.push({
                  ...prev,
                  start: ov.start ?? prev.start,
                  end: ov.end ?? prev.end,
                });
              } else {
                nextItems.push({
                  id,
                  type: "event",
                  title: "…",
                  start: ov.start ?? "",
                  end: ov.end ?? "",
                  allDay: false,
                  masterId: null,
                });
              }
            }
          }

          return nextItems;
        });
      } catch (err) {
        console.error("loadEventsForRange error", err);
        // mantém estado atual se falhar
      } finally {
        cleanupExpiredOverrides();
      }
    },
    [zone, cleanupExpiredOverrides],
  );

  const handleDatesSet = useCallback(
    (startIso: string, endIso: string) => {
      loadEventsForRange(startIso, endIso);
    },
    [loadEventsForRange],
  );

  useEffect(() => {
    const handleRefresh = () => {
      if (currentRangeRef.current.start && currentRangeRef.current.end) {
        loadEventsForRange(currentRangeRef.current.start, currentRangeRef.current.end);
      }
    };
    window.addEventListener("agenda-refresh", handleRefresh);
    return () => window.removeEventListener("agenda-refresh", handleRefresh);
  }, [loadEventsForRange]);

  /* ------------------------------------------------------------------------
   * Manipulação de drag/move de eventos (optimistic update)
   * ------------------------------------------------------------------------ */

  const handleEventsChange = useCallback(
    async ({
      moved,
      deltaDays,
      newStarts,
    }: {
      moved?: CalendarItem[];
      deltaDays?: number;
      newStarts?: { id: string; newStart: string; newEnd?: string | null; type?: string }[];
    }) => {
      const prevItems = items;

      let computedNewStarts: Array<{
        id: string;
        newStart: string | null;
        newEnd?: string | null;
        type?: string;
      }> | undefined;

      // Caso 1: recebemos newStarts explícitos
      if (Array.isArray(newStarts) && newStarts.length > 0) {
        computedNewStarts = newStarts.map((ns) => {
          const original = items.find((it) => it.id === ns.id);
          const targetDateIso =
            (ns as any).targetDate ?? ns.newStart ?? ns.newEnd ?? (ns as any).date ?? (ns as any).dateIso;

          const targetIso = targetDateIso ?? ns.newStart ?? ns.newEnd ?? "";

          if (!original) {
            return {
              id: ns.id,
              newStart: targetIso,
              newEnd: undefined,
              type: ns.type,
            };
          }

          const { newStart, newEnd } = buildNewStartNewEnd(original, targetIso);

          return {
            id: ns.id,
            newStart,
            newEnd,
            type: ns.type ?? original.type,
          };
        });

        if (computedNewStarts && computedNewStarts.length > 0) {
          computedNewStarts.forEach((ns) => {
            addPendingOverride(ns.id, ns.newStart ?? undefined, ns.newEnd ?? undefined, 5_000);
          });

          setItems((curr) =>
            curr.map((p) => {
              const ns = computedNewStarts!.find((n) => n.id === p.id);
              return ns && ns.newStart
                ? { ...p, start: ns.newStart, end: ns.newEnd ?? p.end }
                : p;
            }),
          );
        }
      }
      // Caso 2: apenas deltaDays + lista moved
      else if (deltaDays && Array.isArray(moved)) {
        moved.forEach((m) => {
          const found = items.find((it) => it.id === m.id);
          if (!found) return;

          const newStart =
            DateTime.fromISO(found.start, { zone: "utc" })
              .plus({ days: deltaDays })
              .toUTC()
              .toISO() ?? found.start;

          const newEnd =
            found.end
              ? DateTime.fromISO(found.end, { zone: "utc" })
                  .plus({ days: deltaDays })
                  .toUTC()
                  .toISO() ?? found.end
              : undefined;

          addPendingOverride(m.id, newStart, newEnd, 5_000);
        });

        setItems((curr) =>
          curr.map((p) => {
            const wasMoved = moved.find((m) => m.id === p.id);
            if (!wasMoved) return p;

            const newStart =
              DateTime.fromISO(p.start, { zone: "utc" })
                .plus({ days: deltaDays! })
                .toUTC()
                .toISO() ?? p.start;

            const newEnd =
              p.end
                ? DateTime.fromISO(p.end, { zone: "utc" })
                    .plus({ days: deltaDays! })
                    .toUTC()
                    .toISO() ?? p.end
                : undefined;

            return { ...p, start: newStart, end: newEnd };
          }),
        );
      }

      const payload: any = {
        moved: moved?.map((m) => ({ id: m.id, type: m.type })) ?? [],
        deltaDays: typeof deltaDays === "number" ? deltaDays : undefined,
        newStarts:
          Array.isArray(computedNewStarts) && computedNewStarts.length > 0
            ? computedNewStarts.map((n) => ({
                id: n.id,
                newStart: n.newStart,
                newEnd: n.newEnd,
                type: n.type,
              }))
            : undefined,
      };

      try {
        const res = await fetch("/api/calendar/events", {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          const txt = await res.text();
          console.error("Erro persistindo movimento:", txt);
          pendingOverridesRef.current.clear();

          // Só faz re-fetch se falhou
          if (currentRangeRef.current.start && currentRangeRef.current.end) {
            await loadEventsForRange(
              currentRangeRef.current.start,
              currentRangeRef.current.end,
            );
          } else {
            setItems(prevItems);
          }
          return;
        }

        const json = await res.json();
        const updated = json.updated ?? [];
        const failed = json.failed ?? [];
        
        if (Array.isArray(updated) && updated.length > 0) {
          const updatedMapped: Array<Partial<CalendarItem> & { id: string }> = updated.map(
            (it: any) => {
              const itemData = it.item;

              // ✅ É tarefa se o campo ajusteAutomatico existir (mesmo que undefined)
              const type = "ajusteAutomatico" in itemData ? "task" : "event";

              return {
                id: String(it.id),
                type,
                title: itemData.titulo ?? itemData.title ?? "",
                start: itemData.dataInicio ?? itemData.inicioPrevisto ?? itemData.start,
                end: itemData.dataFim ?? itemData.fimPrevisto ?? itemData.end,
                allDay: !!itemData.allDay,
                masterId: itemData.masterId ?? null,
              };
            },
          );

          setItems((curr) =>
            curr.map((p) => {
              const up = updatedMapped.find((u) => u.id === p.id);
              return up ? { ...p, ...up } : p;
            }),
          );
        }

        if (Array.isArray(failed) && failed.length > 0) {
          console.warn("Alguns movimentos falharam:", failed);
        }

        cleanupExpiredOverrides();
      } catch (err) {
        console.error("Erro ao persistir alterações:", err);
        pendingOverridesRef.current.clear();

        // Só faz re-fetch se deu erro
        if (currentRangeRef.current.start && currentRangeRef.current.end) {
          await loadEventsForRange(
            currentRangeRef.current.start,
            currentRangeRef.current.end,
          );
        } else {
          setItems(prevItems);
        }
      }
    },
    [items, loadEventsForRange, addPendingOverride, cleanupExpiredOverrides],
  );

  /* ------------------------------------------------------------------------
   * Handlers do modal de dia
   * ------------------------------------------------------------------------ */

  const handleEventClick = useCallback((item: CalendarItem) => {
    const dateIso = DateTime.fromISO(item.start, { zone: "utc" }).toISODate() ?? "";

    setDayModalState({
      isOpen: true,
      date: dateIso,
    });
  }, []);

  const handleEditTarefa = useCallback((tarefa: Tarefa) => {
    // Converter Date objects para ISO strings antes de passar
    const tarefaComDatasConvertidas = {
      ...tarefa,
      inicioPrevisto: tarefa.inicioPrevisto instanceof Date
        ? tarefa.inicioPrevisto.toISOString()
        : tarefa.inicioPrevisto,
      fimPrevisto: tarefa.fimPrevisto instanceof Date
        ? tarefa.fimPrevisto.toISOString()
        : tarefa.fimPrevisto,
    };

    setEditModalState({
      isOpen: true,
      type: "tarefa",
      item: tarefaComDatasConvertidas as any,
    });
  }, []);

  const handleEditEvento = useCallback((evento: Evento) => {
    // Converter Date objects para ISO strings antes de passar
    const eventoComDatasConvertidas = {
      ...evento,
      dataInicio: evento.dataInicio instanceof Date
        ? evento.dataInicio.toISOString()
        : evento.dataInicio,
      dataFim: evento.dataFim instanceof Date
        ? evento.dataFim.toISOString()
        : evento.dataFim,
    };

    setEditModalState({
      isOpen: true,
      type: "evento",
      item: eventoComDatasConvertidas as any,
    });
  }, []);

  const handleCloseDayModal = useCallback(() => {
    setDayModalState((prev) => ({ ...prev, isOpen: false }));
  }, []);

  const handleCloseEditModal = useCallback(() => {
    setEditModalState({
      isOpen: false,
      type: null,
      item: null,
    });
  }, []);

  const handleEditModalCreated = useCallback(
    async (payload: any) => {
      try {
        if (editModalState.type === "tarefa" && editModalState.item) {
          // Fazer PUT para atualizar tarefa
          const response = await fetch(
            `/api/tarefas/${(editModalState.item as Tarefa).id}`,
            {
              method: "PUT",
              credentials: "include",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify(payload),
            }
          );

          if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || "Erro ao atualizar tarefa");
          }

          const tarefaAtualizada = await response.json();
          console.log("✅ Tarefa atualizada:", tarefaAtualizada);

          // Fechar modal de edição e reabrir modal de dia
          handleCloseEditModal();
          setDayModalState((prev) => ({
            ...prev,
            isOpen: true,
          }));

          // Recarregar dados do calendário se estiver em um range
          if (currentRangeRef.current.start && currentRangeRef.current.end) {
            await loadEventsForRange(
              currentRangeRef.current.start,
              currentRangeRef.current.end,
            );
          }
        } else if (editModalState.type === "evento" && editModalState.item) {
          // Fazer PUT para atualizar evento
          const response = await fetch(
            `/api/eventos/${(editModalState.item as Evento).id}`,
            {
              method: "PUT",
              credentials: "include",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify(payload),
            }
          );

          if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || "Erro ao atualizar evento");
          }

          const eventoAtualizado = await response.json();
          console.log("✅ Evento atualizado:", eventoAtualizado);

          // Fechar modal de edição e reabrir modal de dia
          handleCloseEditModal();
          setDayModalState((prev) => ({
            ...prev,
            isOpen: true,
          }));

          // Recarregar dados do calendário se estiver em um range
          if (currentRangeRef.current.start && currentRangeRef.current.end) {
            await loadEventsForRange(
              currentRangeRef.current.start,
              currentRangeRef.current.end,
            );
          }
        }
      } catch (err) {
        const errorMsg = (err as Error).message;
        console.error("❌ Erro ao atualizar:", errorMsg);
        alert(`Erro ao atualizar: ${errorMsg}`);
      }
    },
    [editModalState, handleCloseEditModal, loadEventsForRange]
  );

  const handleMoreClick = useCallback((dateIso: string, itemsForDay: CalendarItem[]) => {
    console.log("More for", dateIso, itemsForDay);
  }, []);

  
  const handleDeleteMultiple = async (items: CalendarItem[]) => {
    try {
      const tasks = items.filter(item => item.type === "task");
      const eventItems = items.filter(item => item.type === "event");

      // ✅ OTIMIZAÇÃO: Use Promise.all para requisições paralelas
      const promises = [
        ...tasks.map(task =>
          fetch(`/api/tarefas/${task.id}`, {
            method: "DELETE",
            credentials: "include",
            headers: { Accept: "application/json" },
          }).then(res => {
            if (!res.ok) throw new Error(`Erro ao deletar tarefa ${task.id}: ${res.status}`);
            return { id: task.id, success: true };
          }).catch(err => ({ id: task.id, success: false, error: err.message }))
        ),
        ...eventItems.map(event =>
          fetch(`/api/eventos/${event.id}`, {
            method: "DELETE",
            credentials: "include",
            headers: { Accept: "application/json" },
          }).then(res => {
            if (!res.ok) throw new Error(`Erro ao deletar evento ${event.id}: ${res.status}`);
            return { id: event.id, success: true };
          }).catch(err => ({ id: event.id, success: false, error: err.message }))
        ),
      ];

      const results = await Promise.all(promises);

      // ✅ Verificar se todos foram deletados com sucesso
      const failed = results.filter(r => !r.success);
      if (failed.length > 0) {
        console.error("Alguns itens falharam:", failed);
        throw new Error(`${failed.length} item(ns) não puderam ser deletados`);
      }

      // ✅ Remove itens do estado
      const deletedIds = items.map(item => item.id);
      setItems(prevItems => 
        prevItems.filter(ev => !deletedIds.includes(ev.id))
      );

      // Dispara evento customizado
      window.dispatchEvent(new CustomEvent("agenda-refresh"));

      console.log(`✅ ${items.length} item(ns) deletado(s) com sucesso`);
    } catch (error) {
      console.error("Erro ao deletar múltiplos:", error);
      throw error;
    }
  };
  /* ------------------------------------------------------------------------
   * Render
   * ------------------------------------------------------------------------ */

  return (
    <div className={styles.agendaContainer}>
      <aside className={styles.agendaMenu}>
        <VerticalMenu />
      </aside>

      <div className={styles.agendaContent}>
        <header className={styles.agendaHeader}>
          <Greeting nome={nomeUsuario} />
        </header>

        <div className={styles.agendaActions}>
          <ActionBarClient initialDate={initialDate} />
        </div>

        <main className={styles.agendaMain}>
          <CalendarMonthView
            events={applyOverridesTo(items)}
            initialDate={initialDate}
            onMoreClick={handleMoreClick}
            onEventClick={handleEventClick}
            onEventsChange={handleEventsChange}
            onDatesSet={handleDatesSet}           
            onDeleteMultiple={handleDeleteMultiple}
          />
        </main>
      </div>

      {/* Modal de dia */}
      <DayModal
        isOpen={dayModalState.isOpen}
        initialDate={dayModalState.date}
        onClose={handleCloseDayModal}
        onEditTarefa={handleEditTarefa}
        onEditEvento={handleEditEvento}
      />

      {/* Modal de edição - Tarefa */}
      {editModalState.isOpen && editModalState.type === "tarefa" && editModalState.item && (
        <div className={styles.editModalOverlay} onClick={handleCloseEditModal}>
          <div
            className={styles.editModalContent}
            onClick={(e) => e.stopPropagation()}
          >
            <TaskFormWrapper
              initialDate={
                (() => {
                  const val = (editModalState.item as Tarefa).inicioPrevisto || new Date();
                  if (val instanceof Date) return DateTime.fromJSDate(val).toISODate() ?? undefined;
                  return DateTime.fromISO(String(val)).toISODate() ?? undefined;
                })()
              }
              tarefaData={editModalState.item as Tarefa}
              isEditing={true}
              onCreated={handleEditModalCreated}
              onCancel={handleCloseEditModal}
            />
          </div>
        </div>
      )}

      {/* Modal de edição - Evento */}
      {editModalState.isOpen && editModalState.type === "evento" && editModalState.item && (
        <div className={styles.editModalOverlay} onClick={handleCloseEditModal}>
          <div
            className={styles.editModalContent}
            onClick={(e) => e.stopPropagation()}
          >
            <EventFormWrapper
              initialDate={
                (() => {
                  const val = (editModalState.item as Evento).dataInicio || new Date();
                  if (val instanceof Date) return DateTime.fromJSDate(val).toISODate() ?? undefined;
                  return DateTime.fromISO(String(val)).toISODate() ?? undefined;
                })()
              }
              eventoData={editModalState.item as Evento}
              isEditing={true}
              onCreated={handleEditModalCreated}
              onCancel={handleCloseEditModal}
            />
          </div>
        </div>
      )}
    </div>
  );
}