"use client";

import React, { useState, useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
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
  prioridade?: "BAIXA" | "NORMAL" | "ALTA";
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
  const {
    register,
    handleSubmit,
    watch,
    control,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    defaultValues: tarefaData
      ? {
          titulo: tarefaData.titulo || "",
          descricao: tarefaData.descricao || "",
          date: tarefaData.inicioPrevisto
            ? new Date(tarefaData.inicioPrevisto).toISOString().split("T")[0]
            : initialDate ?? DateTime.now().setZone(defaultZone).toISODate(),
          time: tarefaData.inicioPrevisto
            ? new Date(tarefaData.inicioPrevisto).toISOString().split("T")[1]?.slice(0, 5)
            : "",
          endDate: tarefaData.fimPrevisto
            ? new Date(tarefaData.fimPrevisto).toISOString().split("T")[0]
            : initialDate ?? DateTime.now().setZone(defaultZone).toISODate(),
          endTime: tarefaData.fimPrevisto
            ? new Date(tarefaData.fimPrevisto).toISOString().split("T")[1]?.slice(0, 5)
            : "",
          duracaoEstimadaEmMin: tarefaData.duracaoEstimadaEmMin || 60,
          prioridade: (tarefaData.prioridade as any) || "NORMAL",
          ajusteAutomatico: tarefaData.ajusteAutomatico || false,
          eRotina: tarefaData.eRotina || false,
          frequencia: (tarefaData.frequencia as any) || "NENHUMA",
        }
      : {
          titulo: "",
          descricao: "",
          date: initialDate ?? DateTime.now().setZone(defaultZone).toISODate(),
          time: "",
          endDate: initialDate ?? DateTime.now().setZone(defaultZone).toISODate(),
          endTime: "",
          duracaoEstimadaEmMin: 60,
          prioridade: "NORMAL",
          ajusteAutomatico: false,
          eRotina: false,
          frequencia: "NENHUMA",
        },
  });

  const watched = watch();

  const onSubmit = async (data: FormValues) => {
    try {
      const zone = defaultZone;

      const startLocalIso = data.time && data.time.trim() ? `${data.date}T${data.time}` : `${data.date}T00:00:00`;
      const startDt = DateTime.fromISO(startLocalIso, { zone }).set({ millisecond: 0 });
      const startUtcIso = startDt.toUTC().toISO({ suppressMilliseconds: false });

      let endUtcIso: string | null = null;
      if (data.endDate || data.endTime) {
        const endDate = data.endDate ?? data.date;
        const endTime = (data.endTime ?? data.time) ? (data.endTime ?? data.time) : "23:59:59.999";
        const endLocalIso = `${endDate}T${endTime}`;
        const endDt = DateTime.fromISO(endLocalIso, { zone });

        if (!endDt.isValid) {
          endUtcIso = null;
        } else {
          const endDtWithMs = endDt.set({ millisecond: 999 });
          if (endDtWithMs < startDt) {
            alert("Fim Previsto deve ser posterior ou igual ao Início Previsto");
            return;
          }
          endUtcIso = endDtWithMs.toUTC().toISO({ suppressMilliseconds: false });
        }
      } else {
        endUtcIso = null;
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
      alert("Erro ao processar formulário");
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
        {errors.titulo && <span className={styles.error}>{errors.titulo.message}</span>}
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
        </div>
        <div className={styles.formGroup}>
          <label>Hora Fim</label>
          <input type="time" {...register("endTime")} />
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <div className={styles.formGroup}>
          <label>Duração Estimada (min)</label>
          <input type="number" {...register("duracaoEstimadaEmMin", { valueAsNumber: true })} />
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

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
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
        <button type="button" className={styles.btnSecondary} onClick={() => onCancel?.()}>
          Cancelar
        </button>
        <button type="submit" className={styles.btnPrimary} disabled={isSubmitting}>
          {isSubmitting ? "Salvando..." : isEditing ? "Atualizar" : "Criar"}
        </button>
      </div>
    </form>
  );
}
