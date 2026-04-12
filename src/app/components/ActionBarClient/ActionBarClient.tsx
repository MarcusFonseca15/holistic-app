"use client";

import styles from "./ActionBarClient.module.scss"; 

export default function ActionBarClient() {
  return (
    <div className={styles.actionsRow}>
      <button
        type="button"
        className={styles.actionButton}
        aria-label="Adicionar tarefa"
        onClick={() => {
          /* abrir modal criar tarefa */
        }}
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
  );
}