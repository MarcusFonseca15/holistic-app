"use client";

import { useEffect } from "react";
import { useForm, Controller, type SubmitHandler } from "react-hook-form";
import { DateTime } from "luxon";
import styles from "./EventForm.module.scss";

type FormValues = {
  titulo: string;
  descricao?: string;
  dataInicio?: string;
  horaInicio?: string;
  dataFim?: string;
  horaFim?: string;
  eRotina?: boolean;
  local?: string;
  frequencia?: "NENHUMA" | "DIARIA" | "SEMANAL" | "MENSAL" | "ANUAL";
};

type Evento = {
  id: string;
  titulo: string;
  descricao?: string | null;
  dataInicio: string;
  dataFim?: string | null;
  local?: string | null;
  eRotina?: boolean;
  frequencia?: string | null;
};

export default function EventoForm({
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
  const convertUTCToLocal = (isoString?: string | null) => {
    if (!isoString) return { data: "", hora: "" };
    try {
      const dt = DateTime.fromISO(isoString, { zone: "utc" }).setZone(defaultZone);
      return {
        data: dt.toISODate() || "",
        hora: dt.toFormat("HH:mm") || "",
      };
    } catch (e) {
      console.error("Erro ao converter data:", isoString, e);
      return { data: "", hora: "" };
    }
  };

  const startConverted = eventoData?.dataInicio
    ? convertUTCToLocal(eventoData.dataInicio)
    : { data: "", hora: "" };
  const endConverted = eventoData?.dataFim
    ? convertUTCToLocal(eventoData.dataFim)
    : { data: "", hora: "" };
  const fallbackDate = initialDate ?? DateTime.now().setZone(defaultZone).toISODate() ?? "";

  const {
    register,
    handleSubmit,
    watch,
    control,
    formState: { errors, isSubmitting },
    setError,
    clearErrors,
    reset,
  } = useForm<FormValues>({
    defaultValues: {
      titulo: eventoData?.titulo ?? "",
      descricao: eventoData?.descricao ?? "",
      dataInicio: startConverted.data || fallbackDate,
      horaInicio: startConverted.hora || "",
      dataFim: endConverted.data || "",
      horaFim: endConverted.hora || "",
      eRotina: eventoData?.eRotina ?? false,
      local: eventoData?.local ?? "",
      frequencia: (eventoData?.frequencia as any) ?? "NENHUMA",
    },
  });

  useEffect(() => {
    if (!eventoData) return;

    reset({
      titulo: eventoData.titulo ?? "",
      descricao: eventoData.descricao ?? "",
      dataInicio: startConverted.data || fallbackDate,
      horaInicio: startConverted.hora || "",
      dataFim: endConverted.data || "",
      horaFim: endConverted.hora || "",
      eRotina: eventoData.eRotina ?? false,
      local: eventoData.local ?? "",
      frequencia: (eventoData.frequencia as any) ?? "NENHUMA",
    });
  }, [defaultZone, endConverted.data, endConverted.hora, eventoData, initialDate, reset, startConverted.data, startConverted.hora]);

  const watched = watch();

  const ensureSeconds = (t?: string) => {
    if (!t || !t.trim()) return null;
    if (/^\d{2}:\d{2}$/.test(t.trim())) return `${t.trim()}:00`;
    return t.trim();
  };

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
    const startTimePart = hasStartTime ? (startTimeVal.length === 5 ? `${startTimeVal}:00` : startTimeVal) : "00:00:00";
    const startLocalIso = `${startDatePart}T${startTimePart}`;
    const startDt = DateTime.fromISO(startLocalIso, { zone }).set({ millisecond: 0 });
    if (!startDt.isValid) {
      return { valid: false, message: "Início Previsto inválido" };
    }

    const endDatePart = hasEndDate ? endDateVal : startDatePart;
    const endTimePart = hasEndTime
      ? (endTimeVal.length === 5 ? `${endTimeVal}:00` : endTimeVal)
      : (hasStartTime ? (startTimeVal.length === 5 ? `${startTimeVal}:00` : startTimeVal) : "23:59:59.999");
    const endLocalIso = `${endDatePart}T${endTimePart}`;

    const endDt = DateTime.fromISO(endLocalIso, { zone });
    if (!endDt.isValid) {
      return { valid: false, message: "Fim Previsto inválido" };
    }

    if (endDt < startDt) {
      return { valid: false, message: "Fim Previsto deve ser posterior ou igual ao Início Previsto." };
    }

    return { valid: true };
  };

  const validation = validateStartEnd();

  const onSubmit: SubmitHandler<FormValues> = async (data) => {
    try {
      clearErrors();
      const zone = defaultZone;

      if (!validation.valid) {
        setError("dataInicio", { type: "manual", message: validation.message });
        return;
      }

      const startTimePart = data.horaInicio && data.horaInicio.trim() ? ensureSeconds(data.horaInicio) : "00:00:00";
      const startLocalIso = `${data.dataInicio}T${startTimePart}`;
      const startDt = DateTime.fromISO(startLocalIso, { zone }).set({ millisecond: 0 });
      const inicioUtcIso = startDt.toUTC().toISO({ suppressMilliseconds: false });

      let fimUtcIso: string | null = null;
      if (data.dataFim || data.horaFim) {
        const endDate = data.dataFim ?? data.dataInicio;
        const endTimePart = data.horaFim && data.horaFim.trim()
          ? ensureSeconds(data.horaFim)
          : (data.horaInicio && data.horaInicio.trim() ? ensureSeconds(data.horaInicio) : "23:59:59.999");
        const endLocalIso = `${endDate}T${endTimePart}`;
        const endDt = DateTime.fromISO(endLocalIso, { zone });
        if (!endDt.isValid) {
          setError("dataFim", { type: "manual", message: "Fim Previsto inválido" });
          return;
        }
        const endWithMs = endDt.set({ millisecond: 999 });
        if (endWithMs < startDt) {
          setError("dataFim", { type: "manual", message: "Fim Previsto deve ser posterior ou igual ao Início Previsto" });
          return;
        }
        fimUtcIso = endWithMs.toUTC().toISO({ suppressMilliseconds: false });
      }

      const payload = {
        titulo: data.titulo,
        descricao: data.descricao || "",
        dataInicio: inicioUtcIso,
        dataFim: fimUtcIso,
        eRotina: !!data.eRotina,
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
        const txt = await res.text();
        throw new Error(txt || (isEditing ? `Erro ao atualizar evento: ${res.status}` : `Erro ao criar evento: ${res.status}`));
      }

      const saved = await res.json();
      onCreated?.(saved);
    } catch (err) {
      console.error(err);
      alert(isEditing ? "Erro ao salvar evento. Veja console para detalhes." : "Erro ao criar evento. Veja console para detalhes.");
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className={styles.container}>
      <h2>{isEditing ? "Editar Evento" : "Novo Evento"}</h2>
      <div className={styles.formGrid}>
        <div className={`${styles.field} ${styles.full}`}>
          <label>Título *</label>
          <input type="text" {...register("titulo", { required: "Título é obrigatório" })} />
          {errors.titulo && <div className={styles.error}>{(errors.titulo as any).message}</div>}
        </div>

        <div className={`${styles.field} ${styles.full}`}>
          <label>Descrição</label>
          <textarea {...register("descricao")} />
        </div>

        <div className={styles.field}>
          <label>Data Início</label>
          <input type="date" {...register("dataInicio")} />
        </div>

        <div className={styles.field}>
          <label>Hora Início</label>
          <input type="time" {...register("horaInicio")} />
        </div>

        <div className={styles.field}>
          <label>Data Fim</label>
          <input type="date" {...register("dataFim")} />
        </div>

        <div className={styles.field}>
          <label>Hora Fim</label>
          <input type="time" {...register("horaFim")} />
        </div>

        <div className={styles.field}>
          <label>Modo Rotina</label>
          <Controller
            control={control}
            name="eRotina"
            render={({ field: { value, onChange } }) => (
              <div className={styles.row} role="group" aria-label="Modo Rotina">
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
            )}
          />
        </div>

        <div className={styles.field}>
          <label>Local</label>
          <input type="text" {...register("local")} />
        </div>

        <div className={styles.field}>
          <label>Frequência</label>
          <select {...register("frequencia")}>
            <option value="NENHUMA">NENHUMA</option>
            <option value="DIARIA">DIÁRIA</option>
            <option value="SEMANAL">SEMANAL</option>
            <option value="MENSAL">MENSAL</option>
            <option value="ANUAL">ANUAL</option>
          </select>
        </div>

        {!validation.valid && (
          <div className={`${styles.field} ${styles.full}`}>
            <div className={styles.error}>{validation.message}</div>
          </div>
        )}

        <div className={`${styles.field} ${styles.full}`}>
          <div className={styles.row}>
            <button type="submit" className={styles.btnPrimary} disabled={isSubmitting}>
              {isSubmitting ? "Salvando..." : isEditing ? "Salvar alterações" : "Criar evento"}
            </button>
            {onCancel && (
              <button type="button" className={styles.btnSecondary} onClick={onCancel}>
                Cancelar
              </button>
            )}
          </div>
        </div>
      </div>
    </form>
  );
}