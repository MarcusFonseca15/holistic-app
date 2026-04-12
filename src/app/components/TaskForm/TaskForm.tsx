"use client";

import React, { useMemo } from "react";
import { useForm, Controller } from "react-hook-form";
import { DateTime } from "luxon";
import styles from "./TaskForm.module.scss";

type FormValues = {
  titulo: string;
  descricao?: string;
  date: string; // yyyy-MM-dd (required)
  time?: string; // HH:mm (optional)
  endDate?: string;
  endTime?: string;
  duracaoEstimadaEmMin?: number | null;
  prioridade?: "BAIXA" | "NORMAL" | "ALTA";
  status?: "PENDENTE" | "EM_ANDAMENTO" | "CONCLUIDA";
  ajusteAutomatico?: boolean;
  eRotina?: boolean;
  frequencia?: "NENHUMA" | "DIARIA" | "SEMANAL" | "MENSAL";
  timezone?: string;
};

export default function TaskForm({
  defaultZone = Intl.DateTimeFormat().resolvedOptions().timeZone,
  initialDate,
  onCreated,
  onCancel,
}: {
  defaultZone?: string;
  initialDate?: string; // yyyy-MM-dd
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
    defaultValues: {
      titulo: "",
      descricao: "",
      date: initialDate ?? DateTime.now().setZone(defaultZone).toISODate(),
      time: "",
      endDate: "",
      endTime: "",
      duracaoEstimadaEmMin: 60,
      prioridade: "NORMAL",
      status: "PENDENTE",
      ajusteAutomatico: false,
      eRotina: false,
      frequencia: "NENHUMA",
      timezone: defaultZone,
    },
  });

  const watched = watch();

  // Helper to validate that if start is provided then end must be provided and end >= start
  const validateStartEnd = (): { valid: boolean; message?: string } => {
    const zone = watched.timezone || defaultZone;

    // Detect if user provided any start info
    const hasStartDate = !!(watched.date && watched.date.trim());
    const hasStartTime = !!(watched.time && watched.time.trim());
    const hasStart = hasStartDate || hasStartTime;

    if (!hasStart) {
      // start not provided -> no requirement for end
      return { valid: true };
    }

    // Build start ISO with fallbacks:
    // - if user provided date use it; otherwise fallback to today's date in zone
    const startDatePart = hasStartDate ? watched.date! : DateTime.now().setZone(zone).toISODate();
    const startTimePart = hasStartTime ? watched.time! : "00:00:00";
    const startLocalIso = `${startDatePart}T${startTimePart}`;
    const startDt = DateTime.fromISO(startLocalIso, { zone }).set({ millisecond: 0 });

    if (!startDt.isValid) {
      return { valid: false, message: "Início Previsto inválido" };
    }

    // Determine if user provided any end info
    const hasEndDate = !!(watched.endDate && watched.endDate.trim());
    const hasEndTime = !!(watched.endTime && watched.endTime.trim());
    const hasEnd = hasEndDate || hasEndTime;

    // If no end and no duration, it's invalid because start was provided
    if (!hasEnd && !(watched.duracaoEstimadaEmMin && Number(watched.duracaoEstimadaEmMin) > 0)) {
      return { valid: false, message: "Se Início Previsto for preenchido, informe Fim Previsto ou Duração Estimada." };
    }

    // If has end fields, validate end >= start
    if (hasEnd) {
      const endDatePart = hasEndDate ? watched.endDate! : startDatePart; // fallback to start date if endDate missing
      const endTimePart = hasEndTime ? watched.endTime! : (hasStartTime ? watched.time! : "23:59:59.999");
      const endLocalIso = `${endDatePart}T${endTimePart}`;

      const endDt = DateTime.fromISO(endLocalIso, { zone });
      // ensure endDt valid
      if (!endDt.isValid) {
        return { valid: false, message: "Fim Previsto inválido" };
      }

      // compare (use endDt >= startDt)
      if (endDt < startDt) {
        return { valid: false, message: "Fim Previsto deve ser posterior ou igual ao Início Previsto." };
      }
    }

    return { valid: true };
  };

  const onSubmit = async (data: FormValues) => {
    try {
      // Basic validation: if user had start (date) and provided any end fields -> ensure presence & order
      const zone = data.timezone || defaultZone;     

      // Start local
      const startLocalIso = data.time && data.time.trim() ? `${data.date}T${data.time}` : `${data.date}T00:00:00`;
      const startDt = DateTime.fromISO(startLocalIso, { zone }).set({ millisecond: 0 });
      const startUtcIso = startDt.toUTC().toISO({ suppressMilliseconds: false });

      // End determination
      let endUtcIso: string | null = null;

      if (data.endDate || data.endTime) {
        const endDate = data.endDate ?? data.date;
        const endTime = data.endTime ?? (data.time ?? "23:59:59.999");
        const endLocalIso = `${endDate}T${endTime}`;
        const endDt = DateTime.fromISO(endLocalIso, { zone }).set({ millisecond: 999 });
        if (endDt < startDt) {
          alert("Fim Previsto deve ser posterior ou igual ao Início Previsto");
          return;
        }
        endUtcIso = endDt.toUTC().toISO({ suppressMilliseconds: false });
      } else if (data.duracaoEstimadaEmMin) {
        const endDt = startDt.plus({ minutes: Number(data.duracaoEstimadaEmMin) });
        endUtcIso = endDt.toUTC().toISO({ suppressMilliseconds: false });
      } else {
        endUtcIso = null;
      }

      // Build payload to send to backend. Use ISO strings (backend should parse into Date)
      const payload: any = {
        titulo: data.titulo,
        descricao: data.descricao || null,
        inicioPrevisto: startUtcIso,
        fimPrevisto: endUtcIso,
        duracaoEstimadaEmMin: data.duracaoEstimadaEmMin ?? null,
        prioridade: data.prioridade,
        status: data.status,
        ajusteAutomatico: !!data.ajusteAutomatico,
        eRotina: !!data.eRotina,
        frequencia: data.frequencia,
        timezone: zone,
      };

      console.log(payload);

      // send request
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
      // optionally reset form or close modal handled by parent
    } catch (err) {
      console.error(err);
      alert("Erro ao criar tarefa. Veja console para detalhes.");
    }
  };

  // UI helpers for Sim/Não buttons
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
            background: value ? "linear-gradient(180deg, #5843FF 0%, #472fe6 100%)" : undefined,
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
            background: !value ? "linear-gradient(180deg, #5843FF 0%, #472fe6 100%)" : undefined,
            color: !value ? "#fff" : undefined,
          }}
        >
          Não
        </button>
      </div>
    );
  }

  // Render
  return (
    <form onSubmit={handleSubmit(onSubmit)} className={styles.container}>
      <div className={styles.formGrid}>
        {/* Título */}
        <div className={`${styles.field} ${styles.full}`}>
          <label>Título *</label>
          <input type="text" {...register("titulo", { required: "Título é obrigatório" })} />
          {errors.titulo && <div className={styles.error}>{(errors.titulo as any).message}</div>}
        </div>

        {/* Descrição */}
        <div className={`${styles.field} ${styles.full}`}>
          <label>Descrição</label>
          <textarea {...register("descricao")} />
        </div>     


        <div className={styles.field}>
          <label>Início Previsto - Data</label>
          <input
            type="date"
            className={styles.control}
            {...register("date")}
            defaultValue={watch("date") || ""}
          />
        </div>

        <div className={styles.field}>
          <label>Início Previsto - Hora (opcional)</label>
          <input
            type="time"
            className={styles.control}
            {...register("time")}
            defaultValue={watch("time") || ""}
          />
          <div className={styles.hint}>Se preenchido, fimPrevisto será requerido ou duracaoEstimadaEmMin deve existir.</div>
        </div>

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
          <label>Fim Previsto - Hora (opcional)</label>
          <input
            type="time"
            className={styles.control}
            {...register("endTime")}
            defaultValue={watch("endTime") || ""}
          />
        </div>

        {/* Duração estimada */}
        <div className={styles.field}>
          <label>Duração estimada (min)</label>
          <input
            type="number"
            {...register("duracaoEstimadaEmMin", {
              valueAsNumber: true,
              min: { value: 1, message: "Duração mínima 1 min" },
            })}
            min={1}
          />
          {errors.duracaoEstimadaEmMin && <div className={styles.error}>{(errors.duracaoEstimadaEmMin as any).message}</div>}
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

        {/* Status */}
        <div className={styles.field}>
          <label>Status</label>
          <select {...register("status")}>
            <option value="PENDENTE">PENDENTE</option>
            <option value="EM_ANDAMENTO">EM_ANDAMENTO</option>
            <option value="CONCLUIDA">CONCLUIDA</option>
          </select>
        </div>

        {/* Ajuste Automático */}
        <div className={styles.field}>
          <label>Ajuste Automático</label>
          <Controller
            control={control}
            name="ajusteAutomatico"
            render={({ field: { value, onChange } }) => <ToggleBoolean name="ajusteAutomatico" value={!!value} onChange={onChange} />}
          />
        </div>

        {/* Modo Rotina */}
        <div className={styles.field}>
          <label>Modo Rotina</label>
          <Controller
            control={control}
            name="eRotina"
            render={({ field: { value, onChange } }) => <ToggleBoolean name="eRotina" value={!!value} onChange={onChange} />}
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

        {/* Timezone */}
        <div className={styles.field}>
          <label>Timezone</label>
          <input type="text" {...register("timezone")} />
          <div className={styles.hint}>Padrão: {defaultZone}. Mantenha para garantir conversões corretas.</div>
        </div>

        {/* Errors from start/end validation */}
        {(() => {
          // compute validation error for start/end
          const startEndValidation = validateStartEnd();
          if (!startEndValidation.valid) {
            return (
              <div className={`${styles.field} ${styles.full}`}>
                <div className={styles.error}>{startEndValidation.message}</div>
              </div>
            );
          }
          return null;
        })()}

        {/* Controls */}
        <div className={`${styles.controls}`}>
          <button type="button" className={styles.btnSecondary} onClick={() => onCancel?.()}>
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