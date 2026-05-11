"use client";

import React, { useState } from "react";
import Image from "next/image";

import micIcon from "@/app/assets/mic.svg";
import styles from "./ActionBarClient.module.scss";
import AgendaCreateTaskModal from "../AgendaCreateTaskModal/AgendaCreateTaskModal";
import ModalAudio from "../VoiceModal/VoiceModal";

export default function ActionBarClient({ initialDate }: { initialDate?: string }) {
  const [openCreate, setOpenCreate] = useState(false);
  const [formType, setFormType] = useState<"task" | "event">("task");
  const [openAudio, setOpenAudio] = useState(false);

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
      />
    </>
  );
}