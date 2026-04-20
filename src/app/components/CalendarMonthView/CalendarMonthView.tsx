"use client";

import React, { useRef, useMemo, useState } from "react";
import FullCalendar, {
  EventContentArg,
  EventDropArg,
  DatesSetArg,
  EventApi,
  EventInput,
} from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import interactionPlugin from "@fullcalendar/interaction";
import ptBr from "@fullcalendar/core/locales/pt-br";
import { DateTime } from "luxon";
import styles from "./CalendarMonthView.module.scss";

/**
 * CalendarItem: unified interface for tasks/events passed in
 */
export type CalendarItem = {
  id: string;
  masterId?: string | null;
  type: "task" | "event";
  title: string;
  start: string;
  end?: string | null;
  allDay?: boolean;
  color?: string; // optional per-item color override (hex/string)
  extended?: any;
};

type Props = {
  events: CalendarItem[];
  timezone?: string;
  initialDate?: string; // yyyy-MM-dd
  onMoreClick?: (dateIso: string, items: CalendarItem[]) => void;
  onEventClick?: (item: CalendarItem) => void;
  onEventsChange?: (payload: {
    moved: CalendarItem[];
    deltaDays: number;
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
  const draggingSetRef = useRef<CalendarItem[] | null>(null);

  // Map CalendarItem -> FullCalendar EventInput using documented props
  const fcEvents: EventInput[] = useMemo(() => {
    return events.map((it) => {
      const isTask = it.type === "task";
      const bg = it.color ?? (isTask ? "#5843FF"  : "#484456");
      const border = bg;
      const text = "#ffffff";

      return {
        id: it.id,
        title: it.title,
        start: it.start,
        end: it.end ?? undefined,
        allDay: !!it.allDay,
        backgroundColor: bg,
        borderColor: border,
        textColor: text,
        classNames: [isTask ? "fc-event-task" : "fc-event-evt"],
        extendedProps: {
          calendarItem: it,
          masterId: it.masterId ?? null,
        },
      } as EventInput;
    });
  }, [events]);

  // Render event content (title + optional time)
  const renderEventContent = (arg: EventContentArg) => {
    const title = arg.event.title;
    const start = arg.event.start;
    const allday = arg.event.allDay;

    return (
      <div className={styles.eventContent}>
        <div className="eventTitle" title={title}>
          {title}
        </div>
        {!allday && start ? (
          <div className="eventTime">{DateTime.fromJSDate(start).toFormat("HH:mm")}</div>
        ) : null}
      </div>
    );
  };

  const handleDatesSet = (arg: DatesSetArg) => {
    setCurrentDate(arg.startStr);
    if (onDatesSet) {
      const startIso = DateTime.fromJSDate(arg.start).toUTC().toISO({ suppressMilliseconds: true });
      const endIso = DateTime.fromJSDate(arg.end).toUTC().toISO({ suppressMilliseconds: true });
      onDatesSet(startIso, endIso);
    }
  };

  const handleMoreLinkClick = (arg: any) => {
    const dateIso = DateTime.fromJSDate(arg.date).toISODate();
    const dayStart = DateTime.fromISO(dateIso).startOf("day");
    const dayEnd = dayStart.endOf("day");
    const itemsForDay = events.filter((ev) => {
      const evStart = DateTime.fromISO(ev.start);
      const evEnd = ev.end ? DateTime.fromISO(ev.end) : evStart;
      return evStart <= dayEnd && evEnd >= dayStart;
    });
    onMoreClick?.(dateIso, itemsForDay);
  };

  const handleEventClick = (arg: any) => {
    const item: CalendarItem = (arg.event.extendedProps as any).calendarItem;
    onEventClick?.(item);
  };

  const handleEventDragStart = (evApi: EventApi) => {
    const item: CalendarItem | undefined = (evApi.extendedProps as any).calendarItem;
    if (!item) {
      draggingSetRef.current = null;
      return;
    }
    if (item.masterId) {
      const set = events.filter((x) => x.masterId && x.masterId === item.masterId);
      draggingSetRef.current = set.length > 0 ? set : [item];
    } else {
      draggingSetRef.current = [item];
    }
  };

  const computeDeltaDays = (oldStart: Date, newStart: Date) => {
    const a = DateTime.fromJSDate(oldStart).startOf("day");
    const b = DateTime.fromJSDate(newStart).startOf("day");
    return Math.round(b.diff(a, "days").days);
  };

  const handleEventDrop = (arg: EventDropArg) => {
    try {
      const draggedSet = draggingSetRef.current;
      draggingSetRef.current = null;

      if (!draggedSet || draggedSet.length === 0) {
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

      const primaryOldStart = arg.oldEvent.start!;
      const primaryNewStart = arg.event.start!;
      const deltaDays = computeDeltaDays(primaryOldStart, primaryNewStart);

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

  const handleEventDragStop = () => {
    draggingSetRef.current = null;
  };

  return (
    <div className={styles.calendarWrap}>
      <FullCalendar
        ref={(c) => ((calendarRef as any).current = c)}
        plugins={[dayGridPlugin, interactionPlugin]}
        initialView="dayGridMonth"
        locale={ptBr}
        initialDate={initialDate}
        headerToolbar={{ left: "prev,next today", center: "title", right: "" }}
        dayMaxEvents={4}
        moreLinkContent={(args) => `+${args.num} mais`}
        moreLinkClick={(arg: any) => {
          arg.jsEvent?.preventDefault?.();
          handleMoreLinkClick(arg);
        }}
        events={fcEvents}
        eventContent={renderEventContent}
        eventClick={handleEventClick}
        datesSet={handleDatesSet}
        editable={true}
        eventDragStart={(info) => handleEventDragStart(info.event)}
        eventDrop={handleEventDrop}
        eventDragStop={handleEventDragStop}
        dayMaxEventRows={4}
        showNonCurrentDates={false}
        height="auto"
      />
    </div>
  );
}