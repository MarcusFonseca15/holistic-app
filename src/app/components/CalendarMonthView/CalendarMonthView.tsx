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
import DeleteConfirmationModal from "@/app/components/DeleteConfirmationModal/DeleteConfirmationModal";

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
  eRotina?: boolean;
  concluida?: boolean;
  ajusteAutomatico?: boolean;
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
  onDeleteMultiple?: (items: CalendarItem[]) => Promise<void>; 
  autoAdjustFilterOn?: boolean;             
  onToggleAutoAdjustFilter?: () => void;    
};

export default function CalendarMonthView({
  events,
  timezone,
  initialDate,
  onMoreClick,
  onEventClick,
  onEventsChange,
  onDatesSet,
  onDeleteMultiple,
  autoAdjustFilterOn = false,        
  onToggleAutoAdjustFilter,          
}: Props) {
  const calendarRef = useRef<FullCalendar | null>(null);
  const [currentDate, setCurrentDate] = useState<string | undefined>(initialDate);
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false); 
  const draggingSetRef = useRef<CalendarItem[] | null>(null);

  const prevFcEventMapRef = useRef<Map<string, EventInput>>(new Map());
  const fcEvents: EventInput[] = useMemo(() => {
    const nextMap = new Map<string, EventInput>();
    const out: EventInput[] = [];

    for (const it of events) {
      const id = String(it.id);
      const isTask = it.type === "task";
      const isSelected = selectedIds.has(id); // ✅ NOVO     

      // ✅ Se selecionado, usa vermelho; senão, usa cor original
      const bg = isSelected ? "#ef4444" : (it.color ?? (isTask ? "#5843FF" : "#484456"));
      const border = isSelected ? "#dc2626" : bg;
      const text = "#ffffff";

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
        classNames: [
          isTask ? "fc-event-task" : "fc-event-evt",
          isSelected ? "fc-event-selected" : "",
        ],
        extendedProps: {
          calendarItem: it,
          masterId: it.masterId ?? null,
        },
      };
     
      const prev = prevFcEventMapRef.current.get(id);
      const equal =
        prev &&
        prev.title === newObj.title &&
        prev.start === newObj.start &&
        (prev.end ?? undefined) === (newObj.end ?? undefined) &&
        prev.allDay === newObj.allDay &&
        prev.extendedProps?.calendarItem?.concluida === newObj.extendedProps?.calendarItem?.concluida  &&
        JSON.stringify(prev.extendedProps?.calendarItem?.masterId) ===
        JSON.stringify(newObj.extendedProps.calendarItem.masterId) &&
        prev.backgroundColor === newObj.backgroundColor; 
      
      if (equal && prev) {
        out.push(prev);
        nextMap.set(id, prev);
      } else {
        out.push(newObj);
        nextMap.set(id, newObj);
      }
    }

    prevFcEventMapRef.current = nextMap;
    return out;
  }, [events, selectedIds]);

  const renderEventContent = (arg: EventContentArg) => {
    const title = arg.event.title;
    const start = arg.event.start;
    const end = arg.event.end;
    const allday = arg.event.allDay;
    const isTask = arg.event.classNames?.includes("fc-event-task");
    const calendarItem: CalendarItem = (arg.event.extendedProps as any).calendarItem;


    //console.log("calendarItem", calendarItem.title, calendarItem.concluida);
    const getDeadlineInfo = () => {
      if (!isTask || !calendarItem?.end) return null;
      if (calendarItem.concluida) return null; // ← ignora tarefas concluídas
      const daysLeft = DateTime.fromISO(calendarItem.end).diff(DateTime.now(), "days").days;
      if (daysLeft < 0) return { label: "atrasada", bg: "#7f1d1d" }; 
      if (daysLeft < 1) return { label: "hoje",     bg: "#dc2626" }; 
      if (daysLeft <= 2) return { label: "urgente", bg: "#f59e0b" }; 
      return null;
    };

  const deadline = getDeadlineInfo();

    const isAllDay = (startDate?: Date | null, endDate?: Date | null) => {
      if (!startDate || !endDate) return allday;
      try {
        const s = DateTime.fromJSDate(startDate);
        const e = DateTime.fromJSDate(endDate);
        return (
          s.isValid &&
          e.isValid &&
          s.hour === 0 &&
          s.minute === 0 &&          
          e.hour === 23 &&
          e.minute === 59 
          
        );
      } catch {
        return allday;
      }
    };

    const shouldShowTime = !isAllDay(start, end) && start;

    const TaskIcon = () => (
      <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor">
        <path d="M2 2h8v8H2z" stroke="currentColor" strokeWidth="1.5" fill="none" rx="1" />
        <path
          d="M3.5 6L5 7.5L8.5 4"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </svg>
    );

    const EventIcon = () => (
      <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor">
        <circle cx="6" cy="6" r="5" stroke="currentColor" strokeWidth="1.5" fill="none" />
        <path d="M6 3v3h2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );

    return (
      <div className={styles.eventContent}>
      {shouldShowTime && start && (
        <span className={styles.eventTime}>
          {DateTime.fromJSDate(start).toFormat("HH:mm")}
        </span>
      )}
      <div className={styles.eventTitle} title={title}>
        <span className={styles.eventIcon}>
          {isTask ? <TaskIcon /> : <EventIcon />}
        </span>
        {title}
        {deadline && (
          <span
            className={styles.deadlineBadge}
            style={{ backgroundColor: deadline.bg }}
          >
            {deadline.label}
          </span>
        )}
      </div>
    </div>
    );
  };

  const handleDatesSet = (arg: DatesSetArg) => {
    setCurrentDate(arg.startStr);
    if (onDatesSet) {
      const startIso = DateTime.fromJSDate(arg.start)
        .toUTC()
        .toISO({ suppressMilliseconds: true });
      const endIso = DateTime.fromJSDate(arg.end)
        .toUTC()
        .toISO({ suppressMilliseconds: true });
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
    if (isSelectionMode) {
      const id = arg.event.id;
      const newSelected = new Set(selectedIds);
      if (newSelected.has(id)) {
        newSelected.delete(id);
      } else {
        newSelected.add(id);
      }
      setSelectedIds(newSelected);
    } else {
      const item: CalendarItem = (arg.event.extendedProps as any).calendarItem;
      onEventClick?.(item);
    }
  };

  const handleEventDragStart = (evApi: EventApi) => {
    if (isSelectionMode) return;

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
              newEnd: arg.event.end
                ? DateTime.fromJSDate(arg.event.end!).toUTC().toISO()
                : undefined,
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
          type: it.type,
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

  const handleDeleteSelected = async () => {
    if (selectedIds.size === 0) {
      setShowDeleteModal(false);
      return;
    }

    setIsDeleting(true);
    try {
      const itemsToDelete = events.filter((item) => selectedIds.has(item.id));
      if (itemsToDelete.length === 0) {
        setShowDeleteModal(false);
        return;
      }

      await onDeleteMultiple?.(itemsToDelete);

      setSelectedIds(new Set());
      setIsSelectionMode(false);
      setShowDeleteModal(false);
    } catch (err) {
      console.error("Erro ao deletar:", err);
    } finally {
      setIsDeleting(false);
    }
  };

  const toggleSelectionMode = () => {
    setIsSelectionMode(!isSelectionMode);
    if (!isSelectionMode) {
      setSelectedIds(new Set());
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
        headerToolbar={{
          start: "prev next",
          center: "title",
          end: isSelectionMode 
            ? `today deleteSelected cancelSelection autoAdjustFilter` 
            : `today selectMultiple autoAdjustFilter`, 
        }}
        customButtons={{
          selectMultiple: {
            text: "Excluir",
            click: toggleSelectionMode,
          },
          deleteSelected: {
            text: selectedIds.size > 0 ? `Excluir (${selectedIds.size})` : "Excluir",
            click: () => {
              if (selectedIds.size === 0) return; 
              setShowDeleteModal(true);
            },
          },
          cancelSelection: {
            text: "Cancelar",
            click: () => {
              setIsSelectionMode(false);
              setSelectedIds(new Set());
              setShowDeleteModal(false);
            },
          },
          autoAdjustFilter: {
            text: autoAdjustFilterOn ? "Ajuste automático ✓" : "Ajuste automático",
            click: () => onToggleAutoAdjustFilter?.(),
          },
        }}
        dayMaxEvents={3}
        moreLinkContent={(args) => `+${args.num} mais`}
        moreLinkClick={(arg: any) => {
          arg.jsEvent?.preventDefault?.();
          handleMoreLinkClick(arg);
        }}
        events={fcEvents}
        eventContent={renderEventContent}
        eventClick={handleEventClick}
        datesSet={handleDatesSet}
        editable={!isSelectionMode}
        eventDragStart={(info) => handleEventDragStart(info.event)}
        eventDrop={handleEventDrop}
        eventDragStop={handleEventDragStop}
        dayMaxEventRows={4}
        showNonCurrentDates={false}
        height="100%"
        contentHeight="fixed"
      />

      <DeleteConfirmationModal
        isOpen={showDeleteModal}
        itemCount={selectedIds.size}
        isDeleting={isDeleting}
        onConfirm={handleDeleteSelected}
        onCancel={() => setShowDeleteModal(false)}
      />
    </div>
  );
}