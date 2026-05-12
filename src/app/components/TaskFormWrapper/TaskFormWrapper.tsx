"use client";

import React from "react";
import { useForm } from "react-hook-form";
import { DateTime } from "luxon";
import styles from "../TaskForm/TaskForm.module.scss";

type FormValues = {
  titulo: string;
  descricao?: string;
  date: string;
  time?: string;
  endDate?: string;
  endTime?: string;
  duracaoEstimadaEmMin?: number | null;
  prioridade?: "BAIXA" | "NORMAL" | "ALTA" | "MEDIA";
  ajusteAutomatico?: boolean;
  eRotina?: boolean;
  frequencia?: "NENHUMA" | "DIARIA" | "SEMANAL" | "MENSAL";
};

type Tarefa = {
  id: string;
  titulo: string;
  descricao?: string | null;
  inicioPrevisto?: string | null;
  fimPrevisto?: string | null;
  duracaoEstimadaEmMin?: number | null;
  prioridade?: string | null;
  ajusteAutomatico?: boolean;
  eRotina?: boolean;
  frequencia?: string | null;
};

export default function TaskFormWrapper({
  defaultZone = Intl.DateTimeFormat().resolvedOptions().timeZone,
  initialDate,
  tarefaData,
  isEditing = false,
  onCreated,
  onCancel,
}: {
  defaultZone?: string;
  initialDate?: string;
  tarefaData?: Tarefa;
  isEditing?: boolean;
  onCreated?: (created: any) => void;
  onCancel?: () => void;
}) {
  // Função para converter ISO UTC para local
  const convertUTCToLocal = (isoString?: string | null) => {
    if (!isoString) return { date: "", time: "" };
    try {
      const dt = DateTime.fromISO(isoString, { zone: "utc" }).setZone(defaultZone);
      return {
        date: dt.toISODate() || "",
        time: dt.toFormat("HH:mm") || "",
      };
    } catch (e) {
      console.error("Erro ao converter data:", isoString, e);
      return { date: "", time: "" };
    }
  };

  const startConverted = tarefaData?.inicioPrevisto
    ? convertUTCToLocal(tarefaData.inicioPrevisto)
    : { date: "", time: "" };

  const endConverted = tarefaData?.fimPrevisto
    ? convertUTCToLocal(tarefaData.fimPrevisto)
    : { date: "", time: "" };

  // Para data de início: usar dados da API ou initialDate ou hoje
  const defaultDate = startConverted.date || initialDate || DateTime.now().setZone(defaultZone).toISODate();
  const defaultTime = startConverted.time || "";

  // Para data de fim: usar dados da API, mas NÃO usar initialDate como fallback
  // Se não houver fimPrevisto, deixar vazio
  const defaultEndDate = endConverted.date || "";
  const defaultEndTime = endConverted.time || "";

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setError,
    clearErrors,
  } = useForm<FormValues>({
    defaultValues: {
      titulo: tarefaData?.titulo || "",
      descricao: tarefaData?.descricao || "",
      date: String(defaultDate),
      time: String(defaultTime),
      endDate: String(defaultEndDate),
      endTime: String(defaultEndTime),
      duracaoEstimadaEmMin: tarefaData?.duracaoEstimadaEmMin || 60,
      prioridade: (tarefaData?.prioridade as any) || "NORMAL",
      ajusteAutomatico: tarefaData?.ajusteAutomatico || false,
      eRotina: tarefaData?.eRotina || false,
      frequencia: (tarefaData?.frequencia as any) || "NENHUMA",
    },
  });

  const onSubmit = async (data: FormValues) => {
    try {
      clearErrors();
      const zone = defaultZone;

      // Validação básica
      if (!data.date || String(data.date).trim() === "") {
        setError("date", {
          type: "manual",
          message: "Data de início é obrigatória",
        });
        return;
      }

      // Garantir que são strings e remover "Invalid DateTime"
      const date = String(data.date || "").trim();
      let time = String(data.time || "").trim();
      const endDate = String(data.endDate || "").trim();
      let endTime = String(data.endTime || "").trim();

      // Se contiver "Invalid DateTime", substituir por vazio
      if (time.includes("Invalid")) time = "";
      if (endTime.includes("Invalid")) endTime = "";

      // Adiciona :00 se a hora não tiver segundos
      const formatTime = (t: string) => {
        if (!t) return "00:00:00";
        if (t.length === 5) return `${t}:00`; // HH:mm → HH:mm:00
        return t;
      };

      const timeFormatted = formatTime(time);
      const startLocalIso = `${date}T${timeFormatted}`;

      const startDt = DateTime.fromISO(startLocalIso, { zone });

      if (!startDt.isValid) {
        setError("date", {
          type: "manual",
          message: `Data de início inválida: ${startLocalIso}`,
        });
        return;
      }

      const startUtcIso = startDt.toUTC().toISO({ suppressMilliseconds: false });

      let endUtcIso: string | null = null;

      if (endDate) {
        const endTimeFormatted = formatTime(endTime);
        const endLocalIso = `${endDate}T${endTimeFormatted}`;
        const endDt = DateTime.fromISO(endLocalIso, { zone });

        if (!endDt.isValid) {
          setError("endDate", {
            type: "manual",
            message: `Data de fim inválida: ${endLocalIso}`,
          });
          return;
        }

        if (endDt < startDt) {
          setError("endDate", {
            type: "manual",
            message: "Fim deve ser posterior ou igual ao Início",
          });
          return;
        }

        endUtcIso = endDt.toUTC().toISO({ suppressMilliseconds: false });
      }

      const payload: any = {
        titulo: data.titulo,
        descricao: data.descricao || "",
        inicioPrevisto: startUtcIso,
        fimPrevisto: endUtcIso,
        prioridade: data.prioridade,
        ajusteAutomatico: !!data.ajusteAutomatico,
        eRotina: !!data.eRotina,
        frequencia: data.frequencia,
      };

      onCreated?.(payload);
    } catch (err) {
      console.error(err);
      setError("titulo", {
        type: "manual",
        message: "Erro ao processar formulário",
      });
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className={styles.container}>
      <h2>{isEditing ? "Editar Tarefa" : "Nova Tarefa"}</h2>

      <div className={styles.formGroup}>
        <label>Título *</label>
        <input
          type="text"
          placeholder="Título da tarefa"
          {...register("titulo", { required: "Obrigatório" })}
        />
        {errors.titulo && (
          <span className={styles.error}>{errors.titulo.message}</span>
        )}
      </div>

      <div className={styles.formGroup}>
        <label>Descrição</label>
        <textarea
          placeholder="Descrição (opcional)"
          {...register("descricao")}
          rows={3}
        />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <div className={styles.formGroup}>
          <label>Data Início</label>
          <input type="date" {...register("date")} />
          {errors.date && (
            <span className={styles.error}>{errors.date.message}</span>
          )}
        </div>
        <div className={styles.formGroup}>
          <label>Hora Início</label>
          <input type="time" {...register("time")} />
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <div className={styles.formGroup}>
          <label>Data Fim</label>
          <input type="date" {...register("endDate")} />
          {errors.endDate && (
            <span className={styles.error}>{errors.endDate.message}</span>
          )}
        </div>
        <div className={styles.formGroup}>
          <label>Hora Fim</label>
          <input type="time" {...register("endTime")} />
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <div className={styles.formGroup}>
          <label>Duração Estimada (min)</label>
          <input
            type="number"
            {...register("duracaoEstimadaEmMin", { valueAsNumber: true })}
          />
        </div>
        <div className={styles.formGroup}>
          <label>Prioridade</label>
          <select {...register("prioridade")}>
            <option value="NORMAL">Normal</option>
            <option value="BAIXA">Baixa</option>
            <option value="MEDIA">Média</option>
            <option value="ALTA">Alta</option>
          </select>
        </div>
      </div>

      <div
        style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}
      >
        <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <input type="checkbox" {...register("ajusteAutomatico")} />
          Ajuste Automático
        </label>
        <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <input type="checkbox" {...register("eRotina")} />
          É Rotina
        </label>
        <div className={styles.formGroup}>
          <label>Frequência</label>
          <select {...register("frequencia")}>
            <option value="NENHUMA">Nenhuma</option>
            <option value="DIARIA">Diária</option>
            <option value="SEMANAL">Semanal</option>
            <option value="MENSAL">Mensal</option>
          </select>
        </div>
      </div>

      <div className={styles.formActions}>
        <button
          type="button"
          className={styles.btnSecondary}
          onClick={() => onCancel?.()}
        >
          Cancelar
        </button>
        <button
          type="submit"
          className={styles.btnPrimary}
          disabled={isSubmitting}
        >
          {isSubmitting ? "Salvando..." : isEditing ? "Atualizar" : "Criar"}
        </button>
      </div>
    </form>
  );
}