"use client";

import { useForm } from "react-hook-form";
import { DateTime } from "luxon";
import styles from "../EventForm/EventForm.module.scss";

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
  timezone?: string;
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

export default function EventFormWrapper({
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
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    defaultValues: eventoData
      ? {
          titulo: eventoData.titulo || "",
          descricao: eventoData.descricao || "",
          dataInicio: eventoData.dataInicio
            ? new Date(eventoData.dataInicio).toISOString().split("T")[0]
            : initialDate ?? DateTime.now().setZone(defaultZone).toISODate(),
          horaInicio: eventoData.dataInicio
            ? new Date(eventoData.dataInicio).toISOString().split("T")[1]?.slice(0, 5)
            : "",
          dataFim: eventoData.dataFim
            ? new Date(eventoData.dataFim).toISOString().split("T")[0]
            : initialDate ?? DateTime.now().setZone(defaultZone).toISODate(),
          horaFim: eventoData.dataFim
            ? new Date(eventoData.dataFim).toISOString().split("T")[1]?.slice(0, 5)
            : "",
          eRotina: eventoData.eRotina || false,
          local: eventoData.local || "",
          frequencia: (eventoData.frequencia as any) || "NENHUMA",
          timezone: defaultZone,
        }
      : {
          titulo: "",
          descricao: "",
          dataInicio: initialDate ?? DateTime.now().setZone(defaultZone).toISODate(),
          horaInicio: "",
          dataFim: initialDate ?? DateTime.now().setZone(defaultZone).toISODate(),
          horaFim: "",
          eRotina: false,
          local: "",
          frequencia: "NENHUMA",
          timezone: defaultZone,
        },
  });

  const watched = watch();

  const ensureSeconds = (t?: string) => {
    if (!t || !t.trim()) return null;
    if (/^\d{2}:\d{2}$/.test(t.trim())) return `${t.trim()}:00`;
    return t.trim();
  };

  const onSubmit = async (data: FormValues) => {
    try {
      const zone = defaultZone;
      const norm = (v?: string) => (typeof v === "string" ? v.trim() : "");

      const startDateVal = norm(data.dataInicio);
      const startTimeVal = norm(data.horaInicio);
      const endDateVal = norm(data.dataFim);
      const endTimeVal = norm(data.horaFim);

      const startDatePart = startDateVal || DateTime.now().setZone(zone).toISODate();
      const startTimePart = startTimeVal ? ensureSeconds(startTimeVal) : "00:00:00";
      const startLocalIso = `${startDatePart}T${startTimePart}`;
      const startDt = DateTime.fromISO(startLocalIso, { zone }).set({ millisecond: 0 });

      if (!startDt.isValid) {
        alert("Data de início inválida");
        return;
      }

      const endDatePart = endDateVal || startDatePart;
      const endTimePart = endTimeVal ? ensureSeconds(endTimeVal) : "23:59:59.999";
      const endLocalIso = `${endDatePart}T${endTimePart}`;
      const endDt = DateTime.fromISO(endLocalIso, { zone });

      if (!endDt.isValid) {
        alert("Data de fim inválida");
        return;
      }

      if (endDt < startDt) {
        alert("A data de fim não pode ser anterior à data de início");
        return;
      }

      const startUtcIso = startDt.toUTC().toISO();
      const endUtcIso = endDt.toUTC().toISO();

      const payload: any = {
        titulo: data.titulo,
        descricao: data.descricao || "",
        dataInicio: startUtcIso,
        dataFim: endUtcIso,
        eRotina: !!data.eRotina,
        local: data.local || "",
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
      <h2>{isEditing ? "Editar Evento" : "Novo Evento"}</h2>

      <div className={styles.formGroup}>
        <label>Título *</label>
        <input
          type="text"
          placeholder="Título do evento"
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

      <div className={styles.formGroup}>
        <label>Local</label>
        <input
          type="text"
          placeholder="Local do evento (opcional)"
          {...register("local")}
        />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <div className={styles.formGroup}>
          <label>Data Início</label>
          <input type="date" {...register("dataInicio")} />
        </div>
        <div className={styles.formGroup}>
          <label>Hora Início</label>
          <input type="time" {...register("horaInicio")} />
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <div className={styles.formGroup}>
          <label>Data Fim</label>
          <input type="date" {...register("dataFim")} />
        </div>
        <div className={styles.formGroup}>
          <label>Hora Fim</label>
          <input type="time" {...register("horaFim")} />
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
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
            <option value="ANUAL">Anual</option>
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
