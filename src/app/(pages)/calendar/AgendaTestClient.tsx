"use client";

import React, { useState, useCallback } from "react";
import { DateTime } from "luxon";
import VerticalMenu from "@/app/components/VerticalMenu/VerticalMenu";
import CalendarMonthView, { CalendarItem } from "@/app/components/CalendarMonthView/CalendarMonthView";
import ActionBarClient from "@/app/components/ActionBarClient/ActionBarClient";
import Greeting from "@/app/components/Greetings/Greetings";

import styles from "./agenda.module.scss";

export default function AgendaTestClient({
  nomeUsuario,
  initialDate,
  zone,
}: {
  nomeUsuario: string | null;
  initialDate: string;
  zone: string;
}) {
  const [items, setItems] = useState<CalendarItem[]>([
    // mock items to visualize the calendar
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
      type: "task",
      title: "Evento multi-dia",
      start: DateTime.fromISO(initialDate).plus({ days: 6 }).toUTC().toISO(),
      end: DateTime.fromISO(initialDate).plus({ days: 9 }).toUTC().toISO(),
      allDay: true,
      masterId: "master-1",
    },
    {
      id: "t3",
      type: "task",
      title: "Tarefa curta",
      start: DateTime.fromISO(initialDate).plus({ days: 10 }).toUTC().toISO(),
      allDay: true,
      masterId: null,
    },
  ]);

  const handleEventsChange = useCallback(({ moved, deltaDays, newStarts }: any) => {
    console.log("moved", moved, deltaDays, newStarts);
    // optimistic local update when newStarts provided
    if (newStarts && Array.isArray(newStarts)) {
      setItems((prev) =>
        prev.map((p) => {
          const ns = newStarts.find((n: any) => n.id === p.id);
          return ns ? { ...p, start: ns.newStart, end: ns.newEnd ?? p.end } : p;
        }),
      );
    } else if (deltaDays && Array.isArray(moved)) {
      // fallback: shift moved items
      setItems((prev) =>
        prev.map((p) => {
          if (moved.find((m: CalendarItem) => m.id === p.id)) {
            const s = DateTime.fromISO(p.start).plus({ days: deltaDays }).toUTC().toISO();
            const e = p.end ? DateTime.fromISO(p.end).plus({ days: deltaDays }).toUTC().toISO() : undefined;
            return { ...p, start: s, end: e };
          }
          return p;
        }),
      );
    }
    // In production, call your backend here to persist changes.
  }, []);

  const handleMoreClick = useCallback((dateIso: string, itemsForDay: CalendarItem[]) => {
    console.log("More for", dateIso, itemsForDay);
    // open modal — not implemented here
  }, []);

  const handleEventClick = useCallback((item: CalendarItem) => {
    console.log("Event clicked:", item);
    // open edit/details — not implemented here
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
              console.log("visible range:", start, end);
            }}
          />
        </main>
      </div>
    </div>
  );
}