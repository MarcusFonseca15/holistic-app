"use client";

import React, { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { DateTime } from "luxon";
import micIcon from "@/app/assets/mic.svg";
import styles from "./ActionBarClient.module.scss";
import AgendaCreateTaskModal from "../AgendaCreateTaskModal/AgendaCreateTaskModal";
import ModalAudio from "../VoiceModal/VoiceModal";

export default function ActionBarClient({ initialDate }: { initialDate?: string }) {
  const [openCreate, setOpenCreate] = useState(false);
  const [formType, setFormType] = useState<"task" | "event">("task");
  const [openAudio, setOpenAudio] = useState(false);
  const router = useRouter();

  const executarAcaoInterpretada = async (
    interpretacao: any,
    texto?: string,
    confirmarDelecao = false,
  ) => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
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

        router.refresh();
        window.dispatchEvent(new CustomEvent("agenda-refresh"));
        return { success: true };

      case "deletar": {
        const termo = interpretacao.termo;
        const tipo = interpretacao.tipo;

        // Extrair datas simples do texto (hoje, amanhã, dia DD, DD/MM, weekdays)
        const parsedDates: string[] = [];
        if (texto) {
          const t = texto.toLowerCase();

          if (t.includes("hoje")) parsedDates.push(DateTime.now().setZone(tz).toFormat("yyyy-MM-dd"));
          if (t.includes("amanh")) {
            parsedDates.push(DateTime.now().setZone(tz).plus({ days: 1 }).toFormat("yyyy-MM-dd"));
          }

          // dia DD or dia D
          const diaRegex = /dia\s*(\d{1,2})(?:\/(\d{1,2})(?:\/(\d{2,4}))?)?/g;
          let m;
          const hojeLuxon = DateTime.now().setZone(tz);
          while ((m = diaRegex.exec(t))) {
            const dia = parseInt(m[1], 10);
            const mes = m[2] ? parseInt(m[2], 10) : hojeLuxon.month;
            const ano = m[3]
              ? parseInt(m[3], 10) < 100
                ? 2000 + parseInt(m[3], 10)
                : parseInt(m[3], 10)
              : hojeLuxon.year;
            
            const dt = DateTime.fromObject({ year: ano, month: mes, day: dia }, { zone: tz });
            if (dt.isValid) parsedDates.push(dt.toFormat("yyyy-MM-dd"));
          }

          // weekday names (segunda, terça, quarta, quinta, sexta, sabado, domingo)
          const weekdays = ["domingo","segunda","terça","terca","quarta","quinta","sexta","sábado","sabado"];
          for (const wd of weekdays) {
            if (t.includes(wd)) {
              const mapIndex = {
                domingo: 7,
                segunda: 1,
                terca: 2,
                terça: 2,
                quarta: 3,
                quinta: 4,
                sexta: 5,
                sabado: 6,
                sábado: 6,
              } as Record<string, number>;
              
              const targetWeekday = mapIndex[wd];
              if (targetWeekday !== undefined) {
                let dt = DateTime.now().setZone(tz);
                let diff = targetWeekday - dt.weekday;
                if (diff <= 0) diff += 7;
                dt = dt.plus({ days: diff });
                parsedDates.push(dt.toFormat("yyyy-MM-dd"));
              }
            }
          }
        }

        // Remove duplicatas
        const uniqueDates = Array.from(new Set(parsedDates));

        if (uniqueDates.length === 0) {
          throw new Error("Por favor inclua a data no comando (ex.: 'dia 06', 'hoje', 'segunda').");
        }

        // Se NÃO for a confirmação final, apenas gera o payload do Preview para o Modal
        if (!confirmarDelecao) {
          const previews: { date: string; tarefas: any[]; eventos: any[] }[] = [];
          for (const dateIso of uniqueDates) {
            const tarefasRes = await fetch(`/api/tarefas?date=${dateIso}&tz=${encodeURIComponent(tz)}&q=${encodeURIComponent(termo)}`);
            const eventosRes = await fetch(`/api/eventos?date=${dateIso}&tz=${encodeURIComponent(tz)}&q=${encodeURIComponent(termo)}`);

            const tarefasJson = await tarefasRes.json();
            const eventosJson = await eventosRes.json();

            const tarefas = Array.isArray(tarefasJson.data) ? tarefasJson.data : Array.isArray(tarefasJson) ? tarefasJson : [];
            const eventos = Array.isArray(eventosJson.data) ? eventosJson.data : Array.isArray(eventosJson) ? eventosJson : [];

            previews.push({ date: dateIso, tarefas, eventos });
          }

          return {
            preview: {
              termo,
              tipo,
              datas: uniqueDates,
              previews,
            },
          };
        }

        // Se FOR confirmação final, executa a deleção física
        const res = await fetch("/api/interpretar", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ termo, tipo, datas: uniqueDates, tz }),
        });

        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.error || `Erro ao deletar itens: ${res.status}`);
        }

        router.refresh();
        window.dispatchEvent(new CustomEvent("agenda-refresh"));
        return { success: true, resultado: json };
      }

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
        onCreated={() => {
          window.dispatchEvent(new CustomEvent("agenda-refresh"));
        }}
      />

      <ModalAudio
        open={openAudio}
        onFechar={() => setOpenAudio(false)}
        onExecutarAcao={executarAcaoInterpretada}
      />
    </>
  );
}