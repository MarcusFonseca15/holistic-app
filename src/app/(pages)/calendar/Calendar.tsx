"use client";

import { DateTime } from "luxon";
import { useCallback, useRef, useState } from "react";

import ActionBarClient from "@/app/components/ActionBarClient/ActionBarClient";
import CalendarMonthView, {
  CalendarItem,
} from "@/app/components/CalendarMonthView/CalendarMonthView";
import Greeting from "@/app/components/Greetings/Greetings";
import VerticalMenu from "@/app/components/VerticalMenu/VerticalMenu";

import styles from "./calendar.module.scss";

/** ---------- Helpers de data (Luxon) ---------- */
function isAllDayByConvention(
  startIso?: string | null,
  endIso?: string | null,
) {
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

function setDateKeepTime(originalIso: string, targetDateIso: string) {
  const orig = DateTime.fromISO(originalIso, { zone: "utc" });
  const target = DateTime.fromISO(targetDateIso, { zone: "utc" });
  if (!orig.isValid || !target.isValid) return null;
  const out = orig
    .set({ year: target.year, month: target.month, day: target.day })
    .toUTC();
  return out.toISO();
}

function allDayForTarget(targetDateIso: string) {
  const target = DateTime.fromISO(targetDateIso, { zone: "utc" });
  if (!target.isValid) return { newStart: null, newEnd: null };
  return {
    newStart: target.startOf("day").toUTC().toISO(),
    newEnd: target.endOf("day").toUTC().toISO(),
  };
}

function buildNewStartNewEnd(item: any, targetDateIso: string) {
  const allDay = !!item.allDay || isAllDayByConvention(item.start, item.end);

  if (allDay) {
    if (item.start && item.end) {
      const origStart = DateTime.fromISO(item.start, { zone: "utc" }).startOf(
        "day",
      );
      const origEnd = DateTime.fromISO(item.end, { zone: "utc" }).startOf(
        "day",
      );
      const daysSpan = Math.round(origEnd.diff(origStart, "days").days);
      const newStartDt = DateTime.fromISO(targetDateIso, {
        zone: "utc",
      }).startOf("day");
      const newEndDt = newStartDt.plus({ days: daysSpan }).endOf("day");
      return {
        newStart: newStartDt.toUTC().toISO(),
        newEnd: newEndDt.toUTC().toISO(),
      };
    } else {
      return allDayForTarget(targetDateIso);
    }
  } else {
    const newStart = item.start
      ? setDateKeepTime(item.start, targetDateIso)
      : null;
    let newEnd = undefined;
    if (item.end) {
      const origStart = DateTime.fromISO(item.start, { zone: "utc" });
      const origEnd = DateTime.fromISO(item.end, { zone: "utc" });
      if (origStart.isValid && origEnd.isValid) {
        const duration = origEnd.diff(origStart).as("milliseconds");
        if (newStart) {
          const newStartDt = DateTime.fromISO(newStart, { zone: "utc" });
          newEnd = newStartDt.plus({ milliseconds: duration }).toUTC().toISO();
        }
      } else {
        newEnd = setDateKeepTime(item.end, targetDateIso);
      }
    }
    return { newStart, newEnd };
  }
}

/** ---------- Componente Calendar (correções contra flicker) ---------- */
export default function Calendar({
  nomeUsuario,
  initialDate,
  zone,
}: {
  nomeUsuario: string | null;
  initialDate: string;
  zone: string;
}) {
  // visible range (UTC ISO strings)
  const [currentRange, setCurrentRange] = useState<{
    start?: string;
    end?: string;
  }>({});
  const currentRangeRef = useRef<{ start?: string; end?: string }>({});

  // itens (inicialmente vazio)
  const [items, setItems] = useState<CalendarItem[]>([]);
  // pending overrides (para evitar flicker): Map<id, { start?, end?, expiresAt }>
  const pendingOverridesRef = useRef<
    Map<string, { start?: string; end?: string; expiresAt: number }>
  >(new Map());

  // Aplica overrides a uma lista base (retornada pelo servidor)
  const applyOverridesTo = useCallback((baseItems: CalendarItem[]) => {
    const now = Date.now();
    const map = pendingOverridesRef.current;
    return baseItems.map((it) => {
      const ov = map.get(it.id);
      if (ov && ov.expiresAt > now) {
        return { ...it, start: ov.start ?? it.start, end: ov.end ?? it.end };
      }
      return it;
    });
  }, []);

  // Marca override (ttl em ms)
  const addPendingOverride = useCallback(
    (id: string, start?: string, end?: string, ttlMs = 10000) => {
      const expiresAt = Date.now() + ttlMs;
      pendingOverridesRef.current.set(id, { start, end, expiresAt });
    },
    [],
  );

  // Limpa overrides expirados
  const cleanupExpiredOverrides = useCallback(() => {
    const now = Date.now();
    const map = pendingOverridesRef.current;
    for (const [k, v] of map.entries()) {
      if (v.expiresAt <= now) map.delete(k);
    }
  }, []);

  // substitua sua função fetchRange existente por esta versão
  const fetchRange = useCallback(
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

        // Map server items to CalendarItem
        const mappedServer: CalendarItem[] = data.map((it: any) => ({
          id: String(it.id),
          type: it.type === "event" ? "event" : "task",
          title: it.title,
          start: it.start,
          end: it.end ?? undefined,
          allDay: !!it.allDay,
          masterId: it.masterId ?? null,
        }));

        // Build a map of previous items by id for reference reuse
        setItems((prevItems) => {
          const prevMap = new Map(prevItems.map((i) => [i.id, i]));
          // Reuse object references for items that didn't change to avoid FullCalendar flicker
          const nextItems = mappedServer.map((srv) => {
            const prev = prevMap.get(srv.id);
            if (
              prev &&
              prev.start === srv.start &&
              (prev.end ?? undefined) === (srv.end ?? undefined) &&
              prev.title === srv.title &&
              prev.allDay === srv.allDay
            ) {
              return prev; // reuse same object reference
            }
            // preserve any extra fields that existed on prev (like local-only flags) by merging
            return { ...(prev ?? {}), ...srv };
          });

          // Also keep any currently pending overrides for items not present in server response:
          // If there are overrides for IDs that server didn't return (maybe server omits temporarily),
          // keep them visible by ensuring they exist in nextItems (append or replace).
          const overrides = Array.from(pendingOverridesRef.current.entries());
          for (const [id, ov] of overrides) {
            if (!nextItems.find((it) => it.id === id)) {
              // Try to find in prev map and apply override; otherwise create minimal stub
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
        console.error("fetchRange error", err);
        // no state clearing here — keep existing items
      } finally {
        cleanupExpiredOverrides();
      }
    },
    [zone, cleanupExpiredOverrides],
  );
  const handleDatesSet = useCallback(
    (startIso: string, endIso: string) => {
      fetchRange(startIso, endIso);
    },
    [fetchRange],
  );

  // handleEventsChange: mantém overrides, faz optimistic update, e re-fetch em background
  const handleEventsChange = useCallback(
    async ({ moved, deltaDays, newStarts }: any) => {
      const prev = items;

      let computedNewStarts: Array<any> | undefined = undefined;

      if (Array.isArray(newStarts) && newStarts.length > 0) {
        computedNewStarts = newStarts.map((ns: any) => {
          const original = items.find((it: any) => it.id === ns.id);
          const targetDateIso =
            ns.targetDate ?? ns.newStart ?? ns.newEnd ?? ns.date ?? ns.dateIso;
          const targetIso = targetDateIso ?? ns.newStart ?? ns.newEnd;
          if (!original)
            return {
              id: ns.id,
              newStart: targetIso,
              newEnd: undefined,
              type: ns.type,
            };
          const { newStart, newEnd } = buildNewStartNewEnd(original, targetIso);
          return {
            id: ns.id,
            newStart,
            newEnd,
            type: ns.type ?? original.type,
          };
        });
      }

      if (computedNewStarts && Array.isArray(computedNewStarts)) {
        computedNewStarts.forEach((ns) => {
          addPendingOverride(
            ns.id,
            ns.newStart ?? undefined,
            ns.newEnd ?? undefined,
            10000,
          );
        });

        setItems((prevItems) =>
          prevItems.map((p) => {
            const ns = computedNewStarts!.find((n) => n.id === p.id);
            return ns && ns.newStart
              ? { ...p, start: ns.newStart, end: ns.newEnd ?? p.end }
              : p;
          }),
        );
      } else if (deltaDays && Array.isArray(moved)) {
        moved.forEach((m: any) => {
          const found = items.find((it) => it.id === m.id);
          if (found) {
            const s =
              DateTime.fromISO(found.start, { zone: "utc" })
                .plus({ days: deltaDays })
                .toUTC()
                .toISO() ?? found.start;
            const eRaw = found.end
              ? DateTime.fromISO(found.end, { zone: "utc" })
                  .plus({ days: deltaDays })
                  .toUTC()
                  .toISO()
              : undefined;
            const e: string | undefined = eRaw ?? undefined;
            addPendingOverride(m.id, s, e, 10000);
          }
        });

        setItems((prevItems) =>
          prevItems.map((p) => {
            if (moved.find((m: any) => m.id === p.id)) {
              const s =
                DateTime.fromISO(p.start, { zone: "utc" })
                  .plus({ days: deltaDays })
                  .toUTC()
                  .toISO() ?? p.start;
              const eRaw = p.end
                ? DateTime.fromISO(p.end, { zone: "utc" })
                    .plus({ days: deltaDays })
                    .toUTC()
                    .toISO()
                : undefined;
              const e: string | undefined = eRaw ?? undefined;
              return { ...p, start: s, end: e };
            }
            return p;
          }),
        );
      }

      const payload: any = {
        moved: moved?.map((m: any) => ({ id: m.id, type: m.type })) ?? [],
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
          if (currentRangeRef.current.start && currentRangeRef.current.end) {
            await fetchRange(
              currentRangeRef.current.start,
              currentRangeRef.current.end,
            );
          } else {
            setItems(prev);
          }
          return;
        }

        const json = await res.json();
        const updated = json.updated ?? [];
        const failed = json.failed ?? [];

        if (Array.isArray(updated) && updated.length > 0) {
          const updatedMapped: Array<Partial<CalendarItem> & { id: string }> =
            updated.map((it: any) => ({
              id: it.id,
              type: it.type === "event" ? "event" : "task",
              title: it.title,
              start: it.start,
              end: it.end ?? undefined,
              allDay: !!it.allDay,
              masterId: it.masterId ?? null,
            }));

          setItems((prevItems) =>
            prevItems.map((p) => {
              const up = updatedMapped.find((u) => u.id === p.id);
              return up ? { ...p, ...up } : p;
            }),
          );
        }

        if (Array.isArray(failed) && failed.length > 0) {
          console.warn("Alguns movimentos falharam:", failed);
        }

        // Re-fetch in background but DO NOT clear optimistic UI because pendingOverrides keep item visible
        cleanupExpiredOverrides();
        if (currentRangeRef.current.start && currentRangeRef.current.end) {
          // background fetch (await to ensure merge happens before next user action)
          await fetchRange(
            currentRangeRef.current.start,
            currentRangeRef.current.end,
          );
        }

        // reconcile overrides based on server response (remove if identical)
        if (Array.isArray(updated) && updated.length > 0) {
          updated.forEach((u: any) => {
            const ov = pendingOverridesRef.current.get(u.id);
            if (ov) {
              const ovStart = ov.start
                ? DateTime.fromISO(ov.start, { zone: "utc" }).toISO()
                : null;
              const ovEnd = ov.end
                ? DateTime.fromISO(ov.end, { zone: "utc" }).toISO()
                : null;
              const srvStart = u.start
                ? DateTime.fromISO(u.start, { zone: "utc" }).toISO()
                : null;
              const srvEnd = u.end
                ? DateTime.fromISO(u.end, { zone: "utc" }).toISO()
                : null;
              if (ovStart === srvStart && ovEnd === srvEnd) {
                pendingOverridesRef.current.delete(u.id);
              }
              // else: keep override short-lived; next fetch will reconcile or you may choose server precedence
            }
          });
        }

        cleanupExpiredOverrides();
      } catch (err) {
        console.error("Erro ao persistir alterações:", err);
        pendingOverridesRef.current.clear();
        if (currentRangeRef.current.start && currentRangeRef.current.end) {
          await fetchRange(
            currentRangeRef.current.start,
            currentRangeRef.current.end,
          );
        } else {
          setItems(prev);
        }
      }
    },
    [items, fetchRange, addPendingOverride, cleanupExpiredOverrides],
  );

  const handleMoreClick = useCallback(
    (dateIso: string, itemsForDay: CalendarItem[]) => {
      console.log("More for", dateIso, itemsForDay);
    },
    [],
  );

  const handleEventClick = useCallback((item: CalendarItem) => {
    console.log("Event clicked:", item);
  }, []);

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
            events={items}
            initialDate={initialDate}
            onMoreClick={handleMoreClick}
            onEventClick={handleEventClick}
            onEventsChange={handleEventsChange}
            onDatesSet={(start, end) => {
              handleDatesSet(start, end);
            }}
          />
        </main>
      </div>
    </div>
  );
}
