"use client";

import TaskForm from "../TaskForm/TaskForm";
import styles from "./AgendaCreateTaskModal.module.scss";

type Props = {
  open: boolean;
  onClose: () => void;
  initialDate?: string; // yyyy-MM-dd to prefill
  onCreated?: (created: any) => void;
};

export default function AgendaCreateTaskModal({ open, onClose, initialDate, onCreated }: Props) {
  if (!open) return null;

  return (
    <div role="dialog" aria-modal="true" className={styles.backdrop}>
      <div className={styles.panel}>
        <div className={styles.header}>
          <strong className={styles.title}>Nova tarefa</strong>
          <button className={styles.closeBtn} onClick={onClose} aria-label="Fechar">
            ×
          </button>
        </div>

        <div className={styles.body}>
          <TaskForm
            initialDate={initialDate}
            onCreated={(t) => {
              onCreated?.(t);
              onClose();
            }}
            onCancel={onClose}
          />
        </div>
      </div>
    </div>
  );
}