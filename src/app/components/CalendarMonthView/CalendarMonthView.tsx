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
  color?: string;
  extended?: any;
};

type Props = {
  events: CalendarItem[];
  timezone?: string;
  initialDate?: string;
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

  // Normalize and memoize EventInput list to avoid recreating unchanged event objects.
  // We key by item.id and reuse previous objects from a ref-cache when the fields didn't change.
  const prevFcEventMapRef = useRef<Map<string, EventInput>>(new Map());
  const fcEvents: EventInput[] = useMemo(() => {
    const nextMap = new Map<string, EventInput>();
    const out: EventInput[] = [];

    for (const it of events) {
      const id = String(it.id);
      const isTask = it.type === "task";
      const bg = it.color ?? (isTask ? "#5843FF" : "#484456");
      const border = bg;
      const text = "#ffffff";

      // Normalize end: undefined when not present
      const endVal = it.end ? it.end : undefined;
      const allDayVal = !!it.allDay;

      const newObj: EventInput = {
        id,
        title: it.title,
        start: it.start,
        end: endVal,
        allDay: allDayVal,
        backgroundColor: bg,
        borderColor: border,
        textColor: text,
        classNames: [isTask ? "fc-event-task" : "fc-event-evt"],
        extendedProps: {
          calendarItem: it,
          masterId: it.masterId ?? null,
        },
      };

      const prev = prevFcEventMapRef.current.get(id);
      // compare relevant fields shallowly to decide if we can reuse previous object
      const equal =
        prev &&
        prev.title === newObj.title &&
        prev.start === newObj.start &&
        (prev.end ?? undefined) === (newObj.end ?? undefined) &&
        prev.allDay === newObj.allDay &&
        JSON.stringify(prev.extendedProps?.calendarItem?.masterId) === JSON.stringify(newObj.extendedProps.calendarItem.masterId) &&
        prev.backgroundColor === newObj.backgroundColor;

      if (equal && prev) {
        // reuse previous reference
        out.push(prev);
        nextMap.set(id, prev);
      } else {
        out.push(newObj);
        nextMap.set(id, newObj);
      }
    }

    // swap cache
    prevFcEventMapRef.current = nextMap;
    return out;
  }, [events]);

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

  // add above the return()
const handleEventDidMount = (info: any) => {
  try {
    const el = info.el as HTMLElement;
    if (!el) return;
    if (el.dataset.__styled === "1") return;
    el.dataset.__styled = "1";

    const frame = el.querySelector<HTMLElement>(".fc-event-main-frame, .fc-event-main") as HTMLElement | null;
    if (frame) {
      frame.style.overflow = "hidden";
      frame.style.boxSizing = "border-box";
      frame.style.maxWidth = "100%";
      frame.style.transform = "none";
      // ensure child text doesn't wrap to multiple lines or escape
      frame.style.whiteSpace = "nowrap";
    }

    const titleNode = el.querySelector<HTMLElement>(".fc-event-title, .eventTitle, .fc-event-title-inner") as HTMLElement | null;
    if (titleNode) {
      titleNode.style.overflow = "hidden";
      titleNode.style.textOverflow = "ellipsis";
      titleNode.style.whiteSpace = "nowrap";
      titleNode.style.display = "block";
      titleNode.style.maxWidth = "100%";
      titleNode.style.boxSizing = "border-box";
    }

    const dayCell = el.closest(".fc-daygrid-day-frame") as HTMLElement | null;
    if (dayCell) {
      dayCell.style.overflow = "hidden";
      dayCell.style.position = dayCell.style.position || "relative";
    }
  } catch (err) {
    console.debug("eventDidMount error", err);
  }
};

  return (
    <div className={styles.calendarWrap}>
      <FullCalendar
        ref={(c) => ((calendarRef as any).current = c)}
        plugins={[dayGridPlugin, interactionPlugin]}
        initialView="dayGridMonth"
        locale={ptBr}
        initialDate={initialDate}
        eventDidMount={handleEventDidMount}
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