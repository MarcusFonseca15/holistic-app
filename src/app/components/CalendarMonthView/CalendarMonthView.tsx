"use client";

import React, { useRef, useMemo, useState } from "react";
import FullCalendar, { EventContentArg, EventDropArg, DatesSetArg, EventApi } from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import interactionPlugin from "@fullcalendar/interaction";
import { DateTime } from "luxon";
import styles from "./CalendarMonthView.module.scss";

/**
 * CalendarItem: unified interface for tasks/events passed in
 * - id: unique id per instance (for occurrences, use distinct ids)
 * - masterId?: id of master event (for recurring series), used to group bulk moves
 * - type: "task" | "event"
 * - title
 * - start: ISO string (e.g., 2026-04-12T00:00:00Z)
 * - end?: ISO string (optional)
 * - allDay?: boolean
 * - extended?: any (raw payload)
 */
export type CalendarItem = {
  id: string;
  masterId?: string | null;
  type: "task" | "event";
  title: string;
  start: string;
  end?: string | null;
  allDay?: boolean;
  extended?: any;
};

type Props = {
  events: CalendarItem[];
  timezone?: string;
  initialDate?: string; // yyyy-MM-dd
  onMoreClick?: (dateIso: string, items: CalendarItem[]) => void;
  onEventClick?: (item: CalendarItem) => void;
  onEventsChange?: (payload: {
    moved: CalendarItem[]; // items that moved
    deltaDays: number; // integer delta in days
    newStarts?: { id: string; newStart: string; newEnd?: string | null }[];
  }) => void;
  onDatesSet?: (startIso: string, endIso: string) => void;
};

export default function CalendarMonthView({
  events,
  timezone,
  initialDate,
  onMoreClick,
  onEventClick,
  onEventsChange,
  onDatesSet,
}: Props) {
  const calendarRef = useRef<FullCalendar | null>(null);
  const [currentDate, setCurrentDate] = useState<string | undefined>(initialDate);

  // A ref to store the set of items being dragged (for bulk move)
  const draggingSetRef = useRef<CalendarItem[] | null>(null);

  // Map CalendarItem -> FullCalendar EventInput
  const fcEvents = useMemo(() => {
    return events.map((it) => {
      return {
        id: it.id,
        title: it.title,
        start: it.start,
        end: it.end ?? undefined,
        allDay: !!it.allDay,
        // give classes so we can style differently
        classNames: [it.type === "task" ? "fc-event-task" : "fc-event-evt"],
        extendedProps: {
          calendarItem: it,
          masterId: it.masterId ?? null,
        },
      };
    });
  }, [events]);

  // custom renderer for event content (title, optionally time)
  const renderEventContent = (arg: EventContentArg) => {
    const item: CalendarItem | undefined = (arg.event.extendedProps as any).calendarItem;
    const title = arg.event.title;
    const start = arg.event.start;
    const end = arg.event.end;
    const allday = arg.event.allDay;

    // show only title; optionally add a small time label if not allDay
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
        <div className="eventTitle" title={title} style={{ color: "inherit" }}>
          {title}
        </div>
        {!allday && start ? (
          <div className="eventTime" style={{ color: "inherit", opacity: 0.9 }}>
            {DateTime.fromJSDate(start).toFormat("HH:mm")}
          </div>
        ) : null}
      </div>
    );
  };

  // when user navigates months / calendar view changes
  const handleDatesSet = (arg: DatesSetArg) => {
    setCurrentDate(arg.startStr);
    if (onDatesSet) {
      const startIso = DateTime.fromJSDate(arg.start).toUTC().toISO({ suppressMilliseconds: true });
      const endIso = DateTime.fromJSDate(arg.end).toUTC().toISO({ suppressMilliseconds: true });
      onDatesSet(startIso, endIso);
    }
  };

  // More link click: FullCalendar provides info; we map to date and items
  const handleMoreLinkClick = (arg: any) => {
    // arg.date is a Date object for the day
    const dateIso = DateTime.fromJSDate(arg.date).toISODate();
    // find items for that date (events that intersect the day)
    const dayStart = DateTime.fromISO(dateIso).startOf("day");
    const dayEnd = dayStart.endOf("day");

    const itemsForDay = events.filter((ev) => {
      const evStart = DateTime.fromISO(ev.start);
      const evEnd = ev.end ? DateTime.fromISO(ev.end) : evStart;
      // consider ev that intersects the day
      return evStart <= dayEnd && evEnd >= dayStart;
    });

    onMoreClick?.(dateIso, itemsForDay);
  };

  // event click
  const handleEventClick = (arg: any) => {
    const item: CalendarItem = (arg.event.extendedProps as any).calendarItem;
    onEventClick?.(item);
  };

  // drag start: compute dragging set (bulk move for recurring)
  const handleEventDragStart = (evApi: EventApi) => {
    const item: CalendarItem | undefined = (evApi.extendedProps as any).calendarItem;
    if (!item) {
      draggingSetRef.current = null;
      return;
    }
    if (item.masterId) {
      // bulk: find all events with same masterId from provided events prop
      const set = events.filter((x) => x.masterId && x.masterId === item.masterId);
      draggingSetRef.current = set.length > 0 ? set : [item];
    } else {
      draggingSetRef.current = [item];
    }
  };

  // helper to compute delta days between two Date objects (UTC dates)
  const computeDeltaDays = (oldStart: Date, newStart: Date) => {
    const a = DateTime.fromJSDate(oldStart).startOf("day");
    const b = DateTime.fromJSDate(newStart).startOf("day");
    return Math.round(b.diff(a, "days").days);
  };

  // event drop: when user finishes drag
  const handleEventDrop = (arg: EventDropArg) => {
    try {
      const draggedSet = draggingSetRef.current;
      draggingSetRef.current = null;

      if (!draggedSet || draggedSet.length === 0) {
        // fallback: single event
        const movedItem: CalendarItem = (arg.event.extendedProps as any).calendarItem;
        const deltaDays = computeDeltaDays(arg.oldEvent.start!, arg.event.start!);
        onEventsChange?.({
          moved: [movedItem],
          deltaDays,
          newStarts: [
            {
              id: movedItem.id,
              newStart: DateTime.fromJSDate(arg.event.start!).toUTC().toISO(),
              newEnd: arg.event.end ? DateTime.fromJSDate(arg.event.end!).toUTC().toISO() : undefined,
            },
          ],
        });
        return;
      }

      // We have a set (bulk) — determine delta using the dragged event instance
      const primaryOldStart = arg.oldEvent.start!;
      const primaryNewStart = arg.event.start!;
      const deltaDays = computeDeltaDays(primaryOldStart, primaryNewStart);

      // Build newStarts for each item in the set by shifting start and end by deltaDays
      const newStarts = draggedSet.map((it) => {
        const origStart = DateTime.fromISO(it.start);
        const origEnd = it.end ? DateTime.fromISO(it.end) : undefined;
        const newStart = origStart.plus({ days: deltaDays });
        const newEnd = origEnd ? origEnd.plus({ days: deltaDays }) : undefined;
        return {
          id: it.id,
          newStart: newStart.toUTC().toISO(),
          newEnd: newEnd ? newEnd.toUTC().toISO() : undefined,
        };
      });

      onEventsChange?.({
        moved: draggedSet,
        deltaDays,
        newStarts,
      });
    } catch (err) {
      console.error("error handling drop", err);
    }
  };

  // When an event drag stops (the user cancels), clear dragging set
  const handleEventDragStop = () => {
    draggingSetRef.current = null;
  };

  return (
    <div className={styles.calendarWrap}>
      <FullCalendar
        ref={(c) => {
          // keep ref for potential direct API use
          (calendarRef as any).current = c;
        }}
        plugins={[dayGridPlugin, interactionPlugin]}
        initialView="dayGridMonth"
        initialDate={initialDate}
        headerToolbar={{
          left: "prev,next today",
          center: "title",
          right: "",
        }}
        // limit per day
        dayMaxEvents={4}
        // configure more link text
        moreLinkContent={(args) => {
          return `+${args.num} mais`;
        }}
        // intercept the built-in more link click
        moreLinkClick={(arg: any) => {
          // prevent default popover
          arg.jsEvent?.preventDefault?.();
          handleMoreLinkClick(arg);
        }}
        events={fcEvents}
        eventContent={renderEventContent}
        eventClick={(info) => handleEventClick(info)}
        datesSet={(arg) => handleDatesSet(arg)}
        editable={true}
        eventDragStart={(info) => handleEventDragStart(info.event)}
        eventDrop={(arg) => handleEventDrop(arg)}
        eventDragStop={() => handleEventDragStop()}
        // appearance tweaks
        dayMaxEventRows={4}
        showNonCurrentDates={false}
        height="auto"
      />
    </div>
  );
}


const items: CalendarItem[] = [
  {
    id: "t1",
    type: "task",
    title: "Task: Fix bug",
    start: "2026-04-05T00:00:00Z",
    end: "2026-04-06T00:00:00Z",
    allDay: true,
    masterId: null,
  },
  {
    id: "e1",
    type: "event",
    title: "Event: Reunião",
    start: "2026-04-07T14:00:00Z",
    end: "2026-04-07T15:00:00Z",
    allDay: false,
    masterId: null,
  },
];