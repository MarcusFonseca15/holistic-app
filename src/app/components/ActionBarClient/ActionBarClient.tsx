"use client";

import React, { useState } from "react";
import styles from "./ActionBarClient.module.scss";
import AgendaCreateTaskModal from "../AgendaCreateTaskModal/AgendaCreateTaskModal";


export default function ActionBarClient({ initialDate }: { initialDate?: string }) {
  const [openCreate, setOpenCreate] = useState(false);
  return (
    <>
      <div className={styles.actionsRow}>
        <button
          type="button"
          className={styles.actionButton}
          aria-label="Adicionar tarefa"
          onClick={() => setOpenCreate(true)}
        >
          + Tarefa
        </button>

        <button
          type="button"
          className={styles.actionButton}
          aria-label="Adicionar evento"
          onClick={() => {
            /* abrir modal criar evento */
          }}
        >
          + Evento
        </button>
      </div>

      <AgendaCreateTaskModal
        open={openCreate}
        onClose={() => setOpenCreate(false)}
        initialDate={initialDate}
      />
    </>
  );
}