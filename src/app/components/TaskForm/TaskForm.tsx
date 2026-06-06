"use client";

import React, { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { DateTime } from "luxon";
import styles from "./TaskForm.module.scss";

type SubtarefaLocal = {
  titulo: string;
  ordem: number;
};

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
  frequencia?: "NENHUMA" | "DIARIA" | "SEMANAL" | "MENSAL";
};

export default function TaskForm({
  defaultZone = Intl.DateTimeFormat().resolvedOptions().timeZone,
  initialDate,
  onCreated,
  onCancel,
}: {
  defaultZone?: string;
  initialDate?: string;
  onCreated?: (created: any) => void;
  onCancel?: () => void;
}) {
  const {
    register,
    handleSubmit,
    watch,
    control,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    defaultValues: {
      titulo: "",
      descricao: "",
      date: initialDate ?? DateTime.now().setZone(defaultZone).toISODate(),
      time: "",
      endDate: initialDate ?? DateTime.now().setZone(defaultZone).toISODate(),
      endTime: "",
      duracaoEstimadaEmMin: 60,
      prioridade: "NORMAL",
      ajusteAutomatico: false,
      frequencia: "NENHUMA",
    },
  });

  const watched = watch();

  // --- Subtarefas state ---
  const [subtarefas, setSubtarefas] = useState<SubtarefaLocal[]>([]);
  const [novaSubtarefa, setNovaSubtarefa] = useState("");

  function adicionarSubtarefa() {
    const titulo = novaSubtarefa.trim();
    if (!titulo) return;
    setSubtarefas((prev) => [...prev, { titulo, ordem: prev.length + 1 }]);
    setNovaSubtarefa("");
  }

  function removerSubtarefa(index: number) {
    setSubtarefas((prev) =>
      prev
        .filter((_, i) => i !== index)
        .map((s, i) => ({ ...s, ordem: i + 1 })),
    );
  }

  // --- Date validation ---
  const validateStartEnd = (): { valid: boolean; message?: string } => {
    const zone = defaultZone;

    const hasStartDate = !!(watched.date && watched.date.trim());
    const hasStartTime = !!(watched.time && watched.time.trim());
    const hasStart = hasStartDate || hasStartTime;

    if (!hasStart) return { valid: true };

    const startDatePart = hasStartDate
      ? watched.date!
      : DateTime.now().setZone(zone).toISODate();
    const startTimePart = hasStartTime ? watched.time! : "00:00:00";
    const startDt = DateTime.fromISO(`${startDatePart}T${startTimePart}`, {
      zone,
    }).set({ millisecond: 0 });

    if (!startDt.isValid) return { valid: false, message: "Início Previsto inválido" };

    const hasEndDate = !!(watched.endDate && watched.endDate.trim());
    const hasEndTime = !!(watched.endTime && watched.endTime.trim());
    const hasEnd = hasEndDate || hasEndTime;

    if (!hasEnd) {
      return {
        valid: false,
        message: "Se Início Previsto for preenchido, informe Fim Previsto",
      };
    }

    const endDatePart = hasEndDate ? watched.endDate! : startDatePart;
    const endTimePart = hasEndTime
      ? watched.endTime!
      : hasStartTime
        ? watched.time!
        : "23:59:59.999";
    const endDt = DateTime.fromISO(`${endDatePart}T${endTimePart}`, { zone });

    if (!endDt.isValid) return { valid: false, message: "Fim Previsto inválido" };
    if (endDt < startDt) {
      return {
        valid: false,
        message: "Fim Previsto deve ser posterior ou igual ao Início Previsto.",
      };
    }

    return { valid: true };
  };

  // --- Submit ---
  const onSubmit = async (data: FormValues) => {
    try {
      const zone = defaultZone;

      const startLocalIso =
        data.time && data.time.trim()
          ? `${data.date}T${data.time}`
          : `${data.date}T00:00:00`;
      const startDt = DateTime.fromISO(startLocalIso, { zone }).set({
        millisecond: 0,
      });
      const startUtcIso = startDt.toUTC().toISO({ suppressMilliseconds: false });

      let endUtcIso: string | null = null;

      if (data.endDate || data.endTime) {
        const endDate = data.endDate ?? data.date;
        const endTime =
          data.endTime ?? data.time ? data.endTime ?? data.time : "23:59:59.999";
        const endDt = DateTime.fromISO(`${endDate}T${endTime}`, { zone });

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
      }

      const payload: any = {
        titulo: data.titulo,
        descricao: data.descricao || "",
        inicioPrevisto: startUtcIso,
        fimPrevisto: endUtcIso,
        prioridade: data.prioridade,
        ajusteAutomatico: !!data.ajusteAutomatico,
        eRotina: false,
        frequencia: data.frequencia,
        subtarefas: subtarefas.length > 0 ? subtarefas : undefined,
      };

      console.log(payload);

      const res = await fetch("/api/tarefas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || `Erro ao criar tarefa: ${res.status}`);
      }

      const created = await res.json();
      onCreated?.(created);
    } catch (err) {
      console.error(err);
      alert("Erro ao criar tarefa. Veja console para detalhes.");
    }
  };

  // --- Toggle boolean helper ---
  function ToggleBoolean({
    name,
    value,
    onChange,
  }: {
    name: string;
    value: boolean;
    onChange: (v: boolean) => void;
  }) {
    return (
      <div className={styles.row} role="group" aria-label={name}>
        <button
          type="button"
          className={styles.btnSecondary}
          onClick={() => onChange(true)}
          style={{
            background: value
              ? "linear-gradient(180deg, #5843FF 0%, #472fe6 100%)"
              : undefined,
            color: value ? "#fff" : undefined,
          }}
        >
          Sim
        </button>
        <button
          type="button"
          className={styles.btnSecondary}
          onClick={() => onChange(false)}
          style={{
            background: !value
              ? "linear-gradient(180deg, #5843FF 0%, #472fe6 100%)"
              : undefined,
            color: !value ? "#fff" : undefined,
          }}
        >
          Não
        </button>
      </div>
    );
  }

  // --- Render ---
  return (
    <form onSubmit={handleSubmit(onSubmit)} className={styles.container}>
      <div className={styles.formGrid}>
        {/* Título */}
        <div className={`${styles.field} ${styles.full}`}>
          <label>Título *</label>
          <input
            type="text"
            {...register("titulo", { required: "Título é obrigatório" })}
          />
          {errors.titulo && (
            <div className={styles.error}>{(errors.titulo as any).message}</div>
          )}
        </div>

        {/* Descrição */}
        <div className={`${styles.field} ${styles.full}`}>
          <label>Descrição</label>
          <textarea {...register("descricao")} />
        </div>

        {/* Início Previsto */}
        <div className={styles.field}>
          <label>Início Previsto - Data</label>
          <input
            type="date"
            className={styles.control}
            {...register("date")}
            defaultValue={watch("date") || ""}
          />
          <div className={styles.hint}>
            Se preenchido, Fim Previsto será requerido.
          </div>
        </div>

        <div className={styles.field}>
          <label>Início Previsto - Hora</label>
          <input
            type="time"
            className={styles.control}
            {...register("time")}
            defaultValue={watch("time") || ""}
          />
        </div>

        {/* Fim Previsto */}
        <div className={styles.field}>
          <label>Fim Previsto - Data</label>
          <input
            type="date"
            className={styles.control}
            {...register("endDate")}
            defaultValue={watch("endDate") || ""}
          />
        </div>

        <div className={styles.field}>
          <label>Fim Previsto - Hora</label>
          <input
            type="time"
            className={styles.control}
            {...register("endTime")}
            defaultValue={watch("endTime") || ""}
          />
        </div>

        {/* Prioridade */}
        <div className={styles.field}>
          <label>Prioridade</label>
          <select {...register("prioridade")}>
            <option value="BAIXA">BAIXA</option>
            <option value="NORMAL">NORMAL</option>
            <option value="ALTA">ALTA</option>
          </select>
        </div>

        {/* Ajuste Automático */}
        <div className={styles.field}>
          <label>Ajuste Automático</label>
          <Controller
            control={control}
            name="ajusteAutomatico"
            render={({ field: { value, onChange } }) => (
              <ToggleBoolean
                name="ajusteAutomatico"
                value={!!value}
                onChange={onChange}
              />
            )}
          />
        </div>

        {/* Frequência */}
        <div className={styles.field}>
          <label>Frequência</label>
          <select {...register("frequencia")}>
            <option value="NENHUMA">NENHUMA</option>
            <option value="DIARIA">DIÁRIA</option>
            <option value="SEMANAL">SEMANAL</option>
            <option value="MENSAL">MENSAL</option>
          </select>
        </div>

        {/* Subtarefas */}
        <div className={`${styles.field} ${styles.full}`}>
          <label>Subtarefas</label>

          {subtarefas.length > 0 && (
            <ul className={styles.subtarefaLista}>
              {subtarefas.map((s, i) => (
                <li key={i} className={styles.subtarefaItem}>
                  <span className={styles.subtarefaOrdem}>{s.ordem}.</span>
                  <span className={styles.subtarefaTitulo}>{s.titulo}</span>
                  <button
                    type="button"
                    className={styles.subtarefaRemover}
                    onClick={() => removerSubtarefa(i)}
                    aria-label="Remover subtarefa"
                  >
                    ✕
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className={styles.subtarefaInput}>
            <input
              type="text"
              placeholder="Nova subtarefa..."
              value={novaSubtarefa}
              onChange={(e) => setNovaSubtarefa(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  adicionarSubtarefa();
                }
              }}
            />
            <button
              type="button"
              className={styles.btnSecondary}
              onClick={adicionarSubtarefa}
            >
              + Adicionar
            </button>
          </div>
          <div className={styles.hint}>
            Pressione Enter ou clique em "+ Adicionar".
          </div>
        </div>

        {/* Erro de validação de datas */}
        {(() => {
          const v = validateStartEnd();
          if (!v.valid) {
            return (
              <div className={`${styles.field} ${styles.full}`}>
                <div className={styles.error}>{v.message}</div>
              </div>
            );
          }
          return null;
        })()}

        {/* Controls */}
        <div className={styles.controls}>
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
            disabled={isSubmitting || !validateStartEnd().valid}
          >
            {isSubmitting ? "Criando..." : "Criar tarefa"}
          </button>
        </div>
      </div>
    </form>
  );
}