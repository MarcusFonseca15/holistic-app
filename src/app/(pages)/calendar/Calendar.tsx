"use client";

import React, { useState, useCallback, useRef } from "react";
import { DateTime } from "luxon";
import VerticalMenu from "@/app/components/VerticalMenu/VerticalMenu";
import CalendarMonthView, { CalendarItem } from "@/app/components/CalendarMonthView/CalendarMonthView";
import ActionBarClient from "@/app/components/ActionBarClient/ActionBarClient";
import Greeting from "@/app/components/Greetings/Greetings";

import styles from "./calendar.module.scss";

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
  const [currentRange, setCurrentRange] = useState<{ start?: string; end?: string }>({});
  const currentRangeRef = useRef<{ start?: string; end?: string }>({});

  // initial mock items to visualize — keep for dev; will be replaced by server data
  const [items, setItems] = useState<CalendarItem[]>(
    [
      {
        id: "t1",
        type: "task",
        title: "Teste - Tarefa dia todo",
        start: DateTime.fromISO(initialDate).plus({ days: 2 }).toUTC().toISO(),
        end: DateTime.fromISO(initialDate).plus({ days: 3 }).toUTC().toISO(),
        allDay: true,
        masterId: null,
      },
      {
        id: "e1",
        type: "event",
        title: "Teste - Reunião",
        start: DateTime.fromISO(initialDate).plus({ days: 4, hours: 14 }).toUTC().toISO(),
        end: DateTime.fromISO(initialDate).plus({ days: 4, hours: 15 }).toUTC().toISO(),
        allDay: false,
        masterId: null,
      },
      {
        id: "t2",
        type: "event",
        title: "Evento multi-dia",
        start: DateTime.fromISO(initialDate).plus({ days: 6 }).toUTC().toISO(),
        end: DateTime.fromISO(initialDate).plus({ days: 9 }).toUTC().toISO(),
        allDay: true,
        masterId: "master-1",
      },
      {
        id: "e4",
        type: "event",
        title: "Teste - Reunião",
        start: DateTime.fromISO(initialDate).plus({ days: 4, hours: 14 }).toUTC().toISO(),
        end: DateTime.fromISO(initialDate).plus({ days: 4, hours: 15 }).toUTC().toISO(),
        allDay: false,
        masterId: null,
      },
      {
        id: "t3",
        type: "task",
        title: "Tarefa curta",
        start: DateTime.fromISO(initialDate).plus({ days: 10 }).toUTC().toISO(),
        allDay: false,
        masterId: null,
      },
    ],
  );

  // Helper: fetch events for visible range
  const fetchRange = useCallback(
    async (startIso: string, endIso: string) => {
      try {
        // ensure we store current range
        setCurrentRange({ start: startIso, end: endIso });
        currentRangeRef.current = { start: startIso, end: endIso };

        // call API — include credentials to send cookies
        const params = new URLSearchParams({
          start: startIso,
          end: endIso,
          tz: zone ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
        });
        const res = await fetch(`/api/calendar/events?${params.toString()}`, {
          method: "GET",
          credentials: "include",
          headers: { "Accept": "application/json" },
        });

        if (!res.ok) {
          console.error("Erro ao buscar eventos:", await res.text());
          return;
        }

        const json = await res.json();
        const data: any[] = json.data ?? [];

        // map server shape to CalendarItem expected by CalendarMonthView
        const mapped: CalendarItem[] = data.map((it: any) => ({
          id: it.id,
          type: it.type === "event" ? "event" : "task",
          title: it.title,
          start: it.start,
          end: it.end ?? undefined,
          allDay: !!it.allDay,
          masterId: it.masterId ?? null,
          // extended: it.extended (not part of CalendarItem type but accessible via event.extendedProps in FC)
        }));

        setItems(mapped);
      } catch (err) {
        console.error("fetchRange error", err);
      }
    },
    [zone],
  );

  // handle calendar visible range change (onDatesSet)
  const handleDatesSet = useCallback(
    (startIso: string, endIso: string) => {
      // startIso and endIso are expected to be ISO strings (from CalendarMonthView)
      fetchRange(startIso, endIso);
    },
    [fetchRange],
  );

  // handle optimistic updates and persist to server
  const handleEventsChange = useCallback(
    async ({ moved, deltaDays, newStarts }: any) => {
      console.log("moved", moved, deltaDays, newStarts);

      // Keep snapshot to rollback if needed
      const prev = items;

      // optimistic update locally (same logic you had)
      if (newStarts && Array.isArray(newStarts)) {
        setItems((prevItems) =>
          prevItems.map((p) => {
            const ns = newStarts.find((n: any) => n.id === p.id);
            return ns ? { ...p, start: ns.newStart, end: ns.newEnd ?? p.end } : p;
          }),
        );
      } else if (deltaDays && Array.isArray(moved)) {
        setItems((prevItems) =>
          prevItems.map((p) => {
            if (moved.find((m: CalendarItem) => m.id === p.id)) {
              const s = DateTime.fromISO(p.start).plus({ days: deltaDays }).toUTC().toISO();
              const e = p.end ? DateTime.fromISO(p.end).plus({ days: deltaDays }).toUTC().toISO() : undefined;
              return { ...p, start: s, end: e };
            }
            return p;
          }),
        );
      }

      // Build payload expected by server
      const payload: any = {
        moved: moved?.map((m: any) => ({ id: m.id, type: m.type })) ?? [],
        deltaDays: typeof deltaDays === "number" ? deltaDays : undefined,
        newStarts:
          Array.isArray(newStarts) && newStarts.length > 0
            ? newStarts.map((ns: any) => ({ id: ns.id, newStart: ns.newStart, newEnd: ns.newEnd ?? null, type: ns.type }))
            : undefined,
      };

      try {
        const res = await fetch("/api/calendar/events", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json", "Accept": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          const txt = await res.text();
          console.error("Erro persistindo movimento:", txt);
          // rollback by refetching current range
          if (currentRangeRef.current.start && currentRangeRef.current.end) {
            await fetchRange(currentRangeRef.current.start, currentRangeRef.current.end);
          } else {
            setItems(prev); // fallback rollback
          }
          return;
        }

        const json = await res.json();
        const updated = json.updated ?? [];
        const failed = json.failed ?? [];

        // if server returned updated items, merge them to keep canonical
        if (Array.isArray(updated) && updated.length > 0) {
          // map updated items into CalendarItem and merge
          const updatedMapped = updated.map((it: any) => ({
            id: it.id,
            type: it.type === "event" ? "event" : "task",
            title: it.title,
            start: it.start,
            end: it.end ?? undefined,
            allDay: !!it.allDay,
            masterId: it.masterId ?? null,
          }));

          // replace items with updated versions where applicable
          setItems((prevItems) =>
            prevItems.map((p) => {
              const up = updatedMapped.find((u) => u.id === p.id);
              return up ? { ...p, ...up } : p;
            }),
          );
        }

        if (Array.isArray(failed) && failed.length > 0) {
          console.warn("Alguns movimentos falharam:", failed);
          // re-fetch to ensure consistency
          if (currentRangeRef.current.start && currentRangeRef.current.end) {
            await fetchRange(currentRangeRef.current.start, currentRangeRef.current.end);
          }
        }
      } catch (err) {
        console.error("Erro ao persistir alterações:", err);
        // rollback / refetch
        if (currentRangeRef.current.start && currentRangeRef.current.end) {
          await fetchRange(currentRangeRef.current.start, currentRangeRef.current.end);
        } else {
          setItems(prev);
        }
      }
    },
    [items, fetchRange],
  );

  const handleMoreClick = useCallback((dateIso: string, itemsForDay: CalendarItem[]) => {
    console.log("More for", dateIso, itemsForDay);
    // open modal — implement as needed
  }, []);

  const handleEventClick = useCallback((item: CalendarItem) => {
    console.log("Event clicked:", item);
    // open edit/details — implement as needed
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
              // onDatesSet from CalendarMonthView should provide ISO start/end strings
              // we store and fetch the visible range here
              handleDatesSet(start, end);
            }}
          />
        </main>
      </div>
    </div>
  );
}