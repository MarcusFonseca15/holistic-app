// DeleteConfirmationModal.tsx
import React from "react";
import styles from "./DeleteConfirmationModal.module.scss";

type Props = {
  isOpen: boolean;
  itemCount: number;
  isDeleting: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

export default function DeleteConfirmationModal({
  isOpen,
  itemCount,
  isDeleting,
  onConfirm,
  onCancel,
}: Props) {
  if (!isOpen) return null;

  return (
    <div className={styles.overlay} onClick={onCancel}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <h2>Confirmar exclusão</h2>
          <button className={styles.closeBtn} onClick={onCancel} disabled={isDeleting}>
            ✕
          </button>
        </div>

        <div className={styles.content}>
          <div className={styles.icon}>⚠️</div>
          <p className={styles.message}>
            Você tem certeza que deseja excluir <strong>{itemCount} item(ns)</strong>?
          </p>
          <p className={styles.warning}>
            Esta ação não pode ser desfeita.
          </p>
        </div>

        <div className={styles.footer}>
          <button
            className={styles.btnCancel}
            onClick={onCancel}
            disabled={isDeleting}
          >
            Cancelar
          </button>
          <button
            className={styles.btnDelete}
            onClick={onConfirm}
            disabled={isDeleting}
          >
            {isDeleting ? "Deletando..." : "Excluir"}
          </button>
        </div>
      </div>
    </div>
  );
}