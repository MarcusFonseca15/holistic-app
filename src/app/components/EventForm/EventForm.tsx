"use client";

import React, { useState, useEffect } from "react";
import { useForm, type SubmitHandler } from "react-hook-form";
import { DateTime } from "luxon";
import styles from "./EventForm.module.scss";

// ---- Types ----

type FormValues = {
  titulo: string;
  descricao?: string;
  dataInicio?: string;
  horaInicio?: string;
  dataFim?: string;
  horaFim?: string;
  local?: string;
  frequencia?: "NENHUMA" | "SEMANAL" | "MENSAL" | "ANUAL";
};

type Evento = {
  id: string;
  titulo: string;
  descricao?: string | null;
  dataInicio: string;
  dataFim?: string | null;
  local?: string | null;
  frequencia?: string | null;
};

// ---- Helpers ----

function convertUTCToLocal(isoString: string | null | undefined, zone: string) {
  if (!isoString) return { data: "", hora: "" };
  try {
    const dt = DateTime.fromISO(isoString, { zone: "utc" }).setZone(zone);
    return {
      data: dt.toISODate() ?? "",
      hora: dt.toFormat("HH:mm"),
    };
  } catch (e) {
    console.error("Erro ao converter data:", isoString, e);
    return { data: "", hora: "" };
  }
}

// ---- Component ----

export default function EventForm({
  defaultZone = Intl.DateTimeFormat().resolvedOptions().timeZone,
  initialDate,
  eventoData,
  isEditing = false,
  onCreated,
  onCancel,
}: {
  defaultZone?: string;
  initialDate?: string;
  eventoData?: Evento;
  isEditing?: boolean;
  onCreated?: (created: any) => void;
  onCancel?: () => void;
}) {
  // ✅ Estado para erros do formulário
  const [submitError, setSubmitError] = useState<string>("");

  const startConverted = eventoData?.dataInicio
    ? convertUTCToLocal(eventoData.dataInicio, defaultZone)
    : { data: "", hora: "" };
  const endConverted = eventoData?.dataFim
    ? convertUTCToLocal(eventoData.dataFim, defaultZone)
    : { data: "", hora: "" };

  const fallbackDate = initialDate ?? DateTime.now().setZone(defaultZone).toISODate() ?? "";

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    defaultValues: {
      titulo: eventoData?.titulo ?? "",
      descricao: eventoData?.descricao ?? "",
      dataInicio: startConverted.data || fallbackDate,
      horaInicio: startConverted.hora || "",
      dataFim: endConverted.data || fallbackDate, // ✅ Preenche com data atual
      horaFim: endConverted.hora || "",
      local: eventoData?.local ?? "",
      frequencia: (eventoData?.frequencia as any) ?? "NENHUMA",
    },
  });

  const watched = watch();

  // ✅ Sincroniza dataFim com dataInicio automaticamente
  useEffect(() => {
    if (watched.dataInicio && !endConverted.data) {
      setValue("dataFim", watched.dataInicio);
    }
  }, [watched.dataInicio, endConverted.data, setValue]);

  // ---- Date validation ----

  const validateStartEnd = (): { valid: boolean; message?: string } => {
    const zone = defaultZone;
    const norm = (v?: string) => (typeof v === "string" ? v.trim() : "");

    const startDateVal = norm(watched.dataInicio);
    const startTimeVal = norm(watched.horaInicio);
    const endDateVal = norm(watched.dataFim);
    const endTimeVal = norm(watched.horaFim);

    const hasStartDate = startDateVal !== "";
    const hasStartTime = startTimeVal !== "";
    const hasStart = hasStartDate || hasStartTime;

    const hasEndDate = endDateVal !== "";
    const hasEndTime = endTimeVal !== "";
    const hasEnd = hasEndDate || hasEndTime;

    if (!hasStart && !hasEnd) {
      return { valid: true };
    }

    const startDatePart = hasStartDate ? startDateVal : DateTime.now().setZone(zone).toISODate();
    const startTimePart = hasStartTime
      ? startTimeVal.length === 5
        ? `${startTimeVal}:00`
        : startTimeVal
      : "00:00:00";
    const startLocalIso = `${startDatePart}T${startTimePart}`;
    const startDt = DateTime.fromISO(startLocalIso, { zone }).set({ millisecond: 0 });

    if (!startDt.isValid) {
      return { valid: false, message: "Início inválido" };
    }

    const endDatePart = hasEndDate ? endDateVal : startDatePart;
    const endTimePart = hasEndTime
      ? endTimeVal.length === 5
        ? `${endTimeVal}:00`
        : endTimeVal
      : hasStartTime
        ? startTimePart
        : "23:59:59.999";
    const endLocalIso = `${endDatePart}T${endTimePart}`;

    const endDt = DateTime.fromISO(endLocalIso, { zone });
    if (!endDt.isValid) {
      return { valid: false, message: "Fim inválido" };
    }

    if (endDt < startDt) {
      return {
        valid: false,
        message: "Fim deve ser posterior ou igual ao Início.",
      };
    }

    return { valid: true };
  };

  // ---- Submit ----

  const onSubmit: SubmitHandler<FormValues> = async (data) => {
    try {
      setSubmitError(""); // ✅ Limpa erro anterior
      const zone = defaultZone;
      const validation = validateStartEnd();

      if (!validation.valid) {
        setSubmitError(validation.message || "Erro na validação de datas");
        return;
      }

      const startTimePart =
        data.horaInicio && data.horaInicio.trim()
          ? data.horaInicio.length === 5
            ? `${data.horaInicio}:00`
            : data.horaInicio
          : "00:00:00";
      const startLocalIso = `${data.dataInicio}T${startTimePart}`;
      const startDt = DateTime.fromISO(startLocalIso, { zone }).set({ millisecond: 0 });
      const inicioUtcIso = startDt.toUTC().toISO({ suppressMilliseconds: false });

      let fimUtcIso: string | null = null;
      if (data.dataFim || data.horaFim) {
        const endDate = data.dataFim ?? data.dataInicio;
        const endTimePart =
          data.horaFim && data.horaFim.trim()
            ? data.horaFim.length === 5
              ? `${data.horaFim}:00`
              : data.horaFim
            : data.horaInicio && data.horaInicio.trim()
              ? data.horaInicio.length === 5
                ? `${data.horaInicio}:00`
                : data.horaInicio
              : "23:59:59.999";
        const endLocalIso = `${endDate}T${endTimePart}`;
        const endDt = DateTime.fromISO(endLocalIso, { zone });

        if (!endDt.isValid) {
          setSubmitError("Fim inválido");
          return;
        }

        const endWithMs = endDt.set({ millisecond: 999 });
        if (endWithMs < startDt) {
          setSubmitError("Fim deve ser posterior ou igual ao Início");
          return;
        }

        fimUtcIso = endWithMs.toUTC().toISO({ suppressMilliseconds: false });
      }

      const payload = {
        titulo: data.titulo,
        descricao: data.descricao || "",
        dataInicio: inicioUtcIso,
        dataFim: fimUtcIso,
        local: data.local || "",
        frequencia: data.frequencia ?? "NENHUMA",
      };

      const url = isEditing && eventoData?.id ? `/api/eventos/${eventoData.id}` : "/api/eventos";
      const method = isEditing && eventoData?.id ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        let errorMsg = `Erro ao ${isEditing ? "atualizar" : "criar"} evento: ${res.status}`;
        try {
          const json = JSON.parse(await res.text());
          errorMsg = json.error || errorMsg;
        } catch {
          // Se não for JSON, usa o texto como está
        }
        setSubmitError(`Erro: ${errorMsg}`); // ✅ Erro no form
        return;
      }

      const saved = await res.json();
      onCreated?.(saved);
    } catch (err) {
      console.error(err);
      setSubmitError(`Erro: ${(err as Error).message}`); // ✅ Erro no form
    }
  };

  // ---- Render ----

  const validation = validateStartEnd();

  return (
    <form onSubmit={handleSubmit(onSubmit)} className={styles.container}>
      <div className={styles.formGrid}>

        {/* ✅ Erro geral do formulário */}
        {submitError && (
          <div className={`${styles.field} ${styles.full}`}>
            <div className={styles.errorAlert}>{submitError}</div>
          </div>
        )}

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

        {/* Data Início */}
        <div className={styles.field}>
          <label>Início - Data</label>
          <input type="date" className={styles.control} {...register("dataInicio")} />
          <div className={styles.hint}>Se preenchido, Fim será requerido.</div>
        </div>

        <div className={styles.field}>
          <label>Início - Hora</label>
          <input type="time" className={styles.control} {...register("horaInicio")} />
        </div>

        {/* Data Fim */}
        <div className={styles.field}>
          <label>Fim - Data</label>
          <input type="date" className={styles.control} {...register("dataFim")} />
        </div>

        <div className={styles.field}>
          <label>Fim - Hora</label>
          <input type="time" className={styles.control} {...register("horaFim")} />
        </div>

        {/* Local */}
        <div className={styles.field}>
          <label>Local</label>
          <input type="text" {...register("local")} />
        </div>

        {/* Frequência */}
        <div className={styles.field}>
          <label>Frequência</label>
          <select {...register("frequencia")}>
            <option value="NENHUMA">NENHUMA</option>
            <option value="SEMANAL">SEMANAL</option>
            <option value="MENSAL">MENSAL</option>
            <option value="ANUAL">ANUAL</option>
          </select>
        </div>

        {/* Erro de validação de datas */}
        {!validation.valid && (
          <div className={`${styles.field} ${styles.full}`}>
            <div className={styles.error}>{validation.message}</div>
          </div>
        )}

        {/* Controls */}
        <div className={styles.controls}>
          <button type="button" className={styles.btnSecondary} onClick={() => onCancel?.()}>
            Cancelar
          </button>
          <button
            type="submit"
            className={styles.btnPrimary}
            disabled={isSubmitting || !validation.valid}
          >
            {isSubmitting ? "Salvando..." : isEditing ? "Atualizar evento" : "Criar evento"}
          </button>
        </div>

      </div>
    </form>
  );
}