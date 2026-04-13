"use client";

import { useForm, Controller } from "react-hook-form";
import { DateTime } from "luxon";
import styles from "./EventForm.module.scss";

type FormValues = {
  titulo: string;
  descricao?: string;
  dataInicio?: string; // yyyy-MM-dd
  horaInicio?: string; // HH:mm (optional)
  dataFim?: string;
  horaFim?: string;
  eRotina?: boolean;
  local?: string;
  frequencia?: "NENHUMA" | "DIARIA" | "SEMANAL" | "MENSAL" | "ANUAL";
  timezone?: string;
};

export default function EventoForm({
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
    setValue,
  } = useForm<FormValues>({
    defaultValues: {
      titulo: "",
      descricao: "",
      dataInicio: initialDate ?? DateTime.now().setZone(defaultZone).toISODate(),
      horaInicio: "",
      dataFim: initialDate ?? DateTime.now().setZone(defaultZone).toISODate(),
      horaFim: "",
      eRotina: false,
      local: "",
      frequencia: "NENHUMA",
    },
  });

  const watched = watch();

  // minimal helper to ensure HH:mm becomes HH:mm:ss if needed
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
    console.log(hasEnd, hasStart);
    // If neither start nor end provided, allow (no validation needed)
    if (!hasStart && !hasEnd) {
        return { valid: true };
    }

    // If end provided but start not provided: we still validate end itself.
    // Build start defaults for comparison (start defaults to start of day if missing)
    const startDatePart = hasStartDate ? startDateVal : DateTime.now().setZone(zone).toISODate();
    const startTimePart = hasStartTime ? (startTimeVal.length === 5 ? `${startTimeVal}:00` : startTimeVal) : "00:00:00";
    const startLocalIso = `${startDatePart}T${startTimePart}`;
    const startDt = DateTime.fromISO(startLocalIso, { zone }).set({ millisecond: 0 });
    if (!startDt.isValid) {
        return { valid: false, message: "Início Previsto inválido" };
    }

    // Build end with sensible fallbacks:
    const endDatePart = hasEndDate ? endDateVal : startDatePart;
    const endTimePart = hasEndTime
        ? (endTimeVal.length === 5 ? `${endTimeVal}:00` : endTimeVal)
        : (hasStartTime ? (startTimeVal.length === 5 ? `${startTimeVal}:00` : startTimeVal) : "23:59:59.999");
    const endLocalIso = `${endDatePart}T${endTimePart}`;

    const endDt = DateTime.fromISO(endLocalIso, { zone });
    if (!endDt.isValid) {
        return { valid: false, message: "Fim Previsto inválido" };
    }

    // Compare only if both are meaningful
    if (endDt < startDt) {
        return { valid: false, message: "Fim Previsto deve ser posterior ou igual ao Início Previsto." };
    }

    return { valid: true };
};

  const onSubmit = async (data: FormValues) => {
    try {
      const zone = defaultZone;

      // Start
      const startTimePart = data.horaInicio && data.horaInicio.trim() ? ensureSeconds(data.horaInicio) : "00:00:00";
      const startLocalIso = `${data.dataInicio}T${startTimePart}`;
      const startDt = DateTime.fromISO(startLocalIso, { zone }).set({ millisecond: 0 });     
      const inicioUtcIso = startDt.toUTC().toISO({ suppressMilliseconds: false });

      // End
      let fimUtcIso: string | null = null;
      if (data.dataFim || data.horaFim) {
        const endDate = data.dataFim ?? data.dataInicio;
        const endTimePart = data.horaFim && data.horaFim.trim() ? ensureSeconds(data.horaFim) : (data.horaInicio && data.horaInicio.trim() ? ensureSeconds(data.horaInicio) : "23:59:59.999");
        const endLocalIso = `${endDate}T${endTimePart}`;
        const endDt = DateTime.fromISO(endLocalIso, { zone });
        if (!endDt.isValid) throw new Error("Fim Previsto inválido");
        const endWithMs = endDt.set({ millisecond: 999 });
        if (endWithMs < startDt) {
          alert("Fim Previsto deve ser posterior ou igual ao Início Previsto");
          return;
        }
        fimUtcIso = endWithMs.toUTC().toISO({ suppressMilliseconds: false });
      } else {
        fimUtcIso = null;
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

      const res = await fetch("/api/eventos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const txt = await res.text();
        throw new Error(txt || `Erro ao criar evento: ${res.status}`);
      }

      const created = await res.json();
      onCreated?.(created);
    } catch (err) {
      console.error(err);
      alert("Erro ao criar evento. Veja console para detalhes.");
    }
  };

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

        {/* Data Início */}
        <div className={styles.field}>
          <label>Data Início</label>
          <input type="date" {...register("dataInicio")} defaultValue={watch("dataInicio") || ""} />
        </div>

        <div className={styles.field}>
          <label>Hora Início</label>
          <input type="time" {...register("horaInicio")} defaultValue={watch("horaInicio") || ""} />
        </div>

        {/* Data Fim */}
        <div className={styles.field}>
          <label>Data Fim</label>
          <input type="date" {...register("dataFim")} defaultValue={watch("dataFim") || ""} />
        </div>

        <div className={styles.field}>
          <label>Hora Fim</label>
          <input type="time" {...register("horaFim")} defaultValue={watch("horaFim") || ""} />
        </div>

        {/* Modo Rotina */}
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
            <option value="DIARIA">DIÁRIA</option>
            <option value="SEMANAL">SEMANAL</option>
            <option value="MENSAL">MENSAL</option>
            <option value="ANUAL">ANUAL</option>
          </select>
        </div>

        {/* Validation errors for start/end */}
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
          <button type="button" className={styles.btnSecondary} onClick={() => onCancel?.()}>
            Cancelar
          </button>
          <button type="submit" className={styles.btnPrimary} disabled={isSubmitting || !validateStartEnd().valid}>
            {isSubmitting ? "Criando..." : "Criar evento"}
          </button>
        </div>
      </div>
    </form>
  );
}