"use client";

import React from "react";
import TaskForm from "../TaskForm/TaskForm";
import SubtaskForm from "../SubtaskForm/SubtaskForm";
import EventForm from "../EventForm/EventForm"; 
import styles from "./AgendaCreateTaskModal.module.scss";

type Props = {
  open: boolean;
  onClose: () => void;
  initialDate?: string; // yyyy-MM-dd to prefill
  onCreated?: (created: any) => void;
  // new: either provide the formType OR a custom form component as children
  formType?: "task" | "event" | "subtask";
  // optional: allow passing a custom React node (form) — if provided, it overrides formType
  formComponent?: React.ReactNode;
};

export default function AgendaCreateTaskModal({
  open,
  onClose,
  initialDate,
  onCreated,
  formType = "task",
  formComponent,
}: Props) {
  if (!open) return null;

  // decide title based on formType or custom component presence
  const title =
    formComponent ? "Novo item"
  : formType === "event" ? "Novo evento"
  : formType === "subtask" ? "Nova subtarefa"
  : "Nova tarefa";

  // helper that renders the chosen form with the same onCreated/onCancel contract
  const renderForm = () => {
    if (formComponent) {
      // if user passed a React node, render it (we expect it accepts onCreated/onCancel via props)
      return formComponent;
    }

    if (formType === "event") {
      return (
        <EventForm
          initialDate={initialDate}
          onCreated={(e) => {
            onCreated?.(e);
            onClose();
          }}
          onCancel={onClose}
        />
      );
    }

    if (formType === "subtask") {
  return (
    <SubtaskForm // 👈 seu componente de form de subtarefa
      initialDate={initialDate}
      onCreated={(s) => {
        onCreated?.(s);
        onClose();
      }}
      onCancel={onClose}
    />
  );
}

    // default: task form
    return (
      <TaskForm
        initialDate={initialDate}
        onCreated={(t) => {
          onCreated?.(t);
          onClose();
        }}
        onCancel={onClose}
      />
    );
  };

  return (
    <div role="dialog" aria-modal="true" className={styles.backdrop}>
      <div className={styles.panel}>
        <div className={styles.header}>
          <strong className={styles.title}>{title}</strong>
          <button className={styles.closeBtn} onClick={onClose} aria-label="Fechar">
            ×
          </button>
        </div>

        <div className={styles.body}>{renderForm()}</div>
      </div>
    </div>
  );
}