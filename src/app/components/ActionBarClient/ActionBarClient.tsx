"use client";

import React, { useState } from "react";
import Image from "next/image";

import micIcon from "@/app/assets/mic.svg";
import styles from "./ActionBarClient.module.scss";
import AgendaCreateTaskModal from "../AgendaCreateTaskModal/AgendaCreateTaskModal";
import ModalAudio from "../VoiceModal/VoiceModal";

export default function ActionBarClient({ initialDate }: { initialDate?: string }) {
  const [openCreate, setOpenCreate] = useState(false);
  const [formType, setFormType] = useState<"task" | "event" | "subtask">("task");
  const [openAudio, setOpenAudio] = useState(false);

  const executarAcaoInterpretada = async (interpretacao: any) => {
    switch (interpretacao.acao) {
      case "criar":
        // Executar criação de múltiplos itens
        for (const item of interpretacao.itens) {
          const endpoint = item.tipo === "tarefa" ? "/api/tarefas" : "/api/eventos";
          
          const response = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(item),
          });

          if (!response.ok) {
            const error = await response.json();
            throw new Error(`Erro ao criar ${item.tipo}: ${error.error || response.statusText}`);
          }
        }
        break;

      case "deletar":
        // Para deleção, seria necessário implementar uma API específica
        // Por enquanto, lança erro indicando que não é suportado
        throw new Error("Deleção por voz ainda não implementada");

      case "nao_suportada":
      case "ambiguo":
        throw new Error(interpretacao.motivo);

      default:
        throw new Error("Ação não reconhecida");
    }
  };

  return (
    <>
      <div className={styles.actionsRow}>
        <button
          type="button"
          className={styles.actionButton}
          aria-label="Adicionar tarefa"
          onClick={() => { setFormType("task"); setOpenCreate(true); }}
        >
          + Tarefa
        </button>

        <button
          type="button"
          className={styles.actionButton}
          aria-label="Adicionar evento"
          onClick={() => { setFormType("event"); setOpenCreate(true); }}
        >
          + Evento
        </button>

        <button
          type="button"
          className={styles.actionButton}
          aria-label="Adicionar subtarefa"
           onClick={() => { setFormType("subtask"); setOpenCreate(true); }}
        >
          + Subtarefa
        </button>

        <button
          type="button"
          className={styles.actionButtonMic}
          aria-label="Gravar por voz"
          onClick={() => setOpenAudio(true)}
        >
          <Image
            src={micIcon}
            alt="Microfone"
            width={18}
            height={18}
          />
        </button>
      </div>

      <AgendaCreateTaskModal
        open={openCreate}
        onClose={() => setOpenCreate(false)}
        formType={formType}
        initialDate={initialDate}
      />

      <ModalAudio
        open={openAudio}
        onFechar={() => setOpenAudio(false)}
        onExecutarAcao={executarAcaoInterpretada}
      />
    </>
  );
}