// app/agenda/components/AgendaCreateTaskModal.tsx
"use client";

import TaskForm from "../TaskForm/TaskForm";

type Props = {
  open: boolean;
  onClose: () => void;
  initialDate?: string; // yyyy-MM-dd to prefill
  onCreated?: (created: any) => void;
};

export default function AgendaCreateTaskModal({ open, onClose, initialDate, onCreated }: Props) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      style={{
        position: "fixed",
        inset: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "rgba(0,0,0,0.4)",
        zIndex: 9999,
      }}
    >
      <div style={{ background: "#fff", padding: 18, borderRadius: 8, minWidth: 420 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <strong>Nova tarefa</strong>
          <button onClick={onClose} aria-label="Fechar">
            ×
          </button>
        </div>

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
  );
}