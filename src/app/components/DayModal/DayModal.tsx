"use client";

import React, { useEffect, useState } from "react";
import { DateTime } from "luxon";
import styles from "./DayModal.module.scss";
import { useDayModal } from "@/app/hooks/useDayModal";
import { Tarefa, Evento } from "@/types/dayModal";
import ConfirmationModal from "@/app/components/ConfirmationModal/ConfirmationModal";

type Tab = "tarefas" | "eventos";

type DayModalProps = {
  isOpen: boolean;
  initialDate: string; // yyyy-MM-dd
  onClose: () => void;
  onEditTarefa?: (tarefa: Tarefa) => void;
  onEditEvento?: (evento: Evento) => void;
  onSetRefetch?: (fn: () => void) => void; 
};

export default function DayModal({
  isOpen,
  initialDate,
  onClose,
  onEditTarefa,
  onEditEvento,
  onSetRefetch,
}: DayModalProps) {
  const {
    date,
    tarefas,
    eventos,
    loading,
    error,
    fetchDayData,
    goToDate,
    deleteTarefa,
    deleteEvento,
    finalizeTarefa,
    finalizeEvento,
    toggleSubtarefa,
  } = useDayModal(initialDate, isOpen);

  useEffect(() => {
    onSetRefetch?.(fetchDayData);
  }, [fetchDayData, onSetRefetch]);

  
  const [expandedTarefaId, setExpandedTarefaId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>("tarefas");
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    type: "delete" | "finalize";
    itemId: string;
    itemType: "tarefa" | "evento";
    error?: string;
  }>({
    isOpen: false,
    type: "delete",
    itemId: "",
    itemType: "tarefa",
  });


  if (!isOpen) return null;

  // Função para verificar se é all day (00:00 até 23:59)
  const isAllDay = (inicio?: Date | null, fim?: Date | null) => {
    if (!inicio || !fim) return false;

    try {
      const start = DateTime.fromJSDate(inicio);
      const end = DateTime.fromJSDate(fim);

      return (
        start.isValid &&
        end.isValid &&
        start.hour === 0 &&
        start.minute === 0 &&
        start.second === 0 &&
        end.hour === 23 &&
        end.minute === 59 &&
        end.second === 59
      );
    } catch {
      return false;
    }
  };

  // Formatar hora para exibição
  const formatTime = (date?: Date | null) => {
    if (!date) return "";

    try {
      const dt = DateTime.fromJSDate(date);
      if (!dt.isValid) return "";
      return dt.toFormat("HH:mm");
    } catch {
      return "";
    }
  };

  // Formatar exibição da tarefa
  const formatTarefaDisplay = (tarefa: Tarefa) => {
    const allDay = isAllDay(tarefa.inicioPrevisto, tarefa.fimPrevisto);
    const horaInicio = formatTime(tarefa.inicioPrevisto);

    if (allDay) {
      // All day: não exibe hora
      return `${tarefa.titulo}`;
    }

    if (horaInicio) {
      // Com hora: exibe "HH:mm - Título"
      return `${horaInicio} - ${tarefa.titulo}`;
    }

    // Sem hora: só o título
    return tarefa.titulo;
  };

  // Formatar exibição do evento
  const formatEventoDisplay = (evento: Evento) => {
    const allDay = isAllDay(evento.dataInicio, evento.dataFim);
    const horaInicio = formatTime(evento.dataInicio);

    if (allDay) {
      // All day: não exibe hora
      return `${evento.titulo}`;
    }

    if (horaInicio) {
      // Com hora: exibe "HH:mm - Título"
      return `${horaInicio} - ${evento.titulo}`;
    }

    // Sem hora: só o título
    return evento.titulo;
  };

  // Calcular progresso de uma tarefa
  const calculateProgress = (tarefa: Tarefa): number => {
    if (!tarefa.subtarefas || tarefa.subtarefas.length === 0) {
      return tarefa.estaConcluida ? 100 : 0;
    }

    const completed = tarefa.subtarefas.filter((s) => s.estaConcluida).length;
    return Math.round((completed / tarefa.subtarefas.length) * 100);
  };

  // Formatar data
  const formattedDate = DateTime.fromISO(date)
    .setLocale("pt-BR")
    .toFormat("dd 'de' MMMM 'de' yyyy");

  // Handlers
  const handleDelete = async () => {
    const { itemId, itemType } = confirmModal;

    if (itemType === "tarefa") {
      await deleteTarefa(itemId);
    } else {
      await deleteEvento(itemId);
    }

    setConfirmModal({ ...confirmModal, isOpen: false });
  };

  const handleFinalize = async () => {
    const { itemId, itemType } = confirmModal;

    if (itemType === "tarefa") {
      await finalizeTarefa(itemId);
    } else {
      await finalizeEvento(itemId);
    }

    setConfirmModal({ ...confirmModal, isOpen: false });
  };

  const openDeleteConfirm = (itemId: string, itemType: "tarefa" | "evento") => {
    setConfirmModal({
      isOpen: true,
      type: "delete",
      itemId,
      itemType,
    });
  };

  
  const canFinalizeTarefa = (tarefa: Tarefa): boolean => {
    if (!tarefa.subtarefas || tarefa.subtarefas.length === 0) {
      return true; // Sem subtarefas, pode finalizar
    } 
    return tarefa.subtarefas.every((s) => s.estaConcluida);
  };


  const openFinalizeConfirm = (
  itemId: string,
  itemType: "tarefa" | "evento"
) => {
  
  if (itemType === "tarefa") {
    const tarefa = tarefas.find((t) => t.id === itemId);

    if (tarefa && !canFinalizeTarefa(tarefa)) {      
      setConfirmModal({
        isOpen: true, 
        type: "finalize",
        itemId,
        itemType,
        error: "É necessário finalizar todas as subtarefas antes de finalizar a tarefa.",
      });
      return;
    }
  }

 
  setConfirmModal({
    isOpen: true,
    type: "finalize",
    itemId,
    itemType,
  });
};

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        {/* Close button - acima do header */}
        <button
          className={styles.closeBtn}
          onClick={onClose}
          aria-label="Fechar modal"
        >
          ✕
        </button>

        {/* Header com navegação de datas */}
        <div className={styles.header}>
          <button
            className={styles.navBtn}
            onClick={() => goToDate("prev")}
            disabled={loading}
            aria-label="Dia anterior"
          >
            ←
          </button>

          <h2 className={styles.dateTitle}>{formattedDate}</h2>

          <button
            className={styles.navBtn}
            onClick={() => goToDate("next")}
            disabled={loading}
            aria-label="Próximo dia"
          >
            →
          </button>
        </div>

        {/* Abas */}
        <div className={styles.tabs}>
          <button
            className={`${styles.tab} ${activeTab === "tarefas" ? styles.active : ""}`}
            onClick={() => setActiveTab("tarefas")}
          >
            Tarefas
          </button>
          <button
            className={`${styles.tab} ${activeTab === "eventos" ? styles.active : ""}`}
            onClick={() => setActiveTab("eventos")}
          >
            Eventos
          </button>
        </div>

        {/* Conteúdo */}
        <div className={styles.content}>
          {loading && <div className={styles.loading}>Carregando...</div>}

          {error && <div className={styles.error}>{error}</div>}

          {!loading && activeTab === "tarefas" && (
            <div className={styles.list}>
              {tarefas.length === 0 ? (
                <p className={styles.empty}>Nenhuma tarefa neste dia</p>
              ) : (
                tarefas.map((tarefa) => {
                  const progress = calculateProgress(tarefa);
                  const isCompleted = tarefa.estaConcluida;
                  const isExpanded = expandedTarefaId === tarefa.id;
                  const hasSubtarefas =
                    tarefa.subtarefas && tarefa.subtarefas.length > 0;

                  return (
                    <div key={tarefa.id}>
                    {/* Card da tarefa */}
                    <div
                      className={`${styles.item} ${
                        isCompleted ? styles.completed : ""
                      }`}
                      style={{
                        borderLeftColor: isCompleted
                          ? "#22c55e"
                          : progress > 0
                            ? "var(--primary)"
                            : "#d1d5db",
                      }}
                    >
                      <div className={styles.itemContent}>
                        <div className={styles.itemInfo}>
                          <div className={styles.titleWithExpand}>
                            <h3>{formatTarefaDisplay(tarefa)}</h3>
                          </div>
                        </div>

                        {/* ✅ Botão e Progresso DENTRO do card, na mesma linha */}
                        {hasSubtarefas && (
                          <div className={styles.expandButtonRow}>
                            <button
                              className={`${styles.expandBtn} ${
                                isExpanded ? styles.expanded : ""
                              }`}
                              onClick={() =>
                                setExpandedTarefaId(
                                  isExpanded ? null : tarefa.id
                                )
                              }
                              title={
                                isExpanded
                                  ? "Colapsar subtarefas"
                                  : "Expandir subtarefas"
                              }
                            >
                              <span className={styles.badge}>
                                {tarefa.subtarefas.length}
                              </span>
                              {isExpanded ? "Ocultar" : "Ver"} subtarefas
                            </button>

                            {tarefa.subtarefas.length > 1 && (
                              <p className={styles.progress}>
                                {progress}%
                                {` (${tarefa.subtarefas.filter((s) => s.estaConcluida).length}/${tarefa.subtarefas.length})`}
                              </p>
                            )}
                          </div>
                        )}
                      </div>

                      <div className={styles.actions}>
                        {!isCompleted && (
                          <button
                            className={`${styles.btn} ${styles.finalize}`}
                            onClick={() =>
                              openFinalizeConfirm(tarefa.id, "tarefa")
                            }
                            disabled={false}
                            title={
                              canFinalizeTarefa(tarefa)
                                ? "Finalizar tarefa"
                                : "É necessário finalizar todas as subtarefas"
                            }
                          >
                            FINALIZAR
                          </button>
                        )}
                        <button
                          className={`${styles.btn} ${styles.edit}`}
                          onClick={() => onEditTarefa?.(tarefa)}
                          title="Editar tarefa"
                        >
                          EDITAR
                        </button>
                        <button
                          className={`${styles.btn} ${styles.delete}`}
                          onClick={() =>
                            openDeleteConfirm(tarefa.id, "tarefa")
                          }
                          title="Deletar tarefa"
                        >
                          EXCLUIR
                        </button>
                      </div>
                    </div>

                    {/* Checklist de subtarefas (expandido) */}
                    {isExpanded && hasSubtarefas && (
                      <div className={styles.subtarefasContainer}>
                        {tarefa.subtarefas.map((subtarefa) => (
                          <div
                            key={subtarefa.id}
                            className={`${styles.subtarefaItem} ${
                              subtarefa.estaConcluida
                                ? styles.subtarefaConcluida
                                : ""
                            }`}
                          >
                            <input
                              type="checkbox"
                              className={styles.subtarefaCheckbox}
                              checked={subtarefa.estaConcluida}
                              onChange={() =>
                                toggleSubtarefa(
                                  tarefa.id,
                                  subtarefa.id,
                                  subtarefa.estaConcluida
                                )
                              }
                              id={`subtarefa-${subtarefa.id}`}
                            />
                            <label
                              htmlFor={`subtarefa-${subtarefa.id}`}
                              className={styles.subtarefaLabel}
                            >
                              {subtarefa.titulo}
                            </label>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  );
                })
              )}
            </div>
          )}

          {!loading && activeTab === "eventos" && (
            <div className={styles.list}>
              {eventos.length === 0 ? (
                <p className={styles.empty}>Nenhum evento neste dia</p>
              ) : (
                eventos.map((evento) => (
                  <div key={evento.id} className={styles.item}>
                    <div className={styles.itemContent}>
                      <div className={styles.itemInfo}>
                        <h3>{formatEventoDisplay(evento)}</h3>
                        <p className={styles.eventTime}>
                          {!isAllDay(evento.dataInicio, evento.dataFim) &&
                            formatTime(evento.dataInicio) &&
                            `${formatTime(evento.dataInicio)} • `}
                          {evento.local && `${evento.local}`}
                        </p>
                      </div>
                    </div>

                    <div className={styles.actions}>                      
                      <button
                        className={`${styles.btn} ${styles.edit}`}
                        onClick={() => onEditEvento?.(evento)}
                        title="Editar evento"
                      >
                        EDITAR
                      </button>
                      <button
                        className={`${styles.btn} ${styles.delete}`}
                        onClick={() => openDeleteConfirm(evento.id, "evento")}
                        title="Deletar evento"
                      >
                        EXCLUIR
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* Confirmation Modal */}
      <ConfirmationModal
        isOpen={confirmModal.isOpen}
        title={
          confirmModal.type === "delete"
            ? "Deletar item"
            : "Finalizar item"
        }
        message={
          confirmModal.error ||
          (confirmModal.type === "delete"
            ? "Tem certeza que deseja deletar este item? Esta ação não pode ser desfeita."
            : "Tem certeza que deseja finalizar este item?")
        }
        confirmText={confirmModal.type === "delete" ? "Deletar" : "Finalizar"}
        isDangerous={confirmModal.type === "delete"}
        onConfirm={
          confirmModal.error
            ? undefined // ✅ Sem botão de confirmação se houver erro
            : confirmModal.type === "delete"
              ? handleDelete
              : handleFinalize
        }
        onCancel={() =>
          setConfirmModal({ ...confirmModal, isOpen: false })
        }
      />
    </div>
  );
}