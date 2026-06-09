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
  // Função para converter ISO UTC para local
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

  // Para data de início: usar dados da API ou initialDate ou hoje
  const defaultDataInicio = startConverted.data || initialDate || DateTime.now().setZone(defaultZone).toISODate();
  const defaultHoraInicio = startConverted.hora || "";

  // Para data de fim: usar dados da API, mas NÃO usar initialDate como fallback
  // Se não houver dataFim, deixar vazio
  const defaultDataFim = endConverted.data || "";
  const defaultHoraFim = endConverted.hora || "";

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setError,
    clearErrors,
  } = useForm<FormValues>({
    defaultValues: {
      titulo: eventoData?.titulo || "",
      descricao: eventoData?.descricao || "",
      dataInicio: String(defaultDataInicio),
      horaInicio: String(defaultHoraInicio),
      dataFim: String(defaultDataFim),
      horaFim: String(defaultHoraFim),
      eRotina: eventoData?.eRotina || false,
      local: eventoData?.local || "",
      frequencia: (eventoData?.frequencia as any) || "NENHUMA",
    },
  });

  const onSubmit = async (data: FormValues) => {
    try {
      clearErrors();
      const zone = defaultZone;

      // Validação básica
      if (!data.dataInicio || String(data.dataInicio).trim() === "") {
        setError("dataInicio", {
          type: "manual",
          message: "Data de início é obrigatória",
        });
        return;
      }

      // Garantir que são strings e remover "Invalid DateTime"
      const dataInicio = String(data.dataInicio || "").trim();
      let horaInicio = String(data.horaInicio || "").trim();
      const dataFim = String(data.dataFim || "").trim();
      let horaFim = String(data.horaFim || "").trim();

      // Se contiver "Invalid DateTime", substituir por vazio
      if (horaInicio.includes("Invalid")) horaInicio = "";
      if (horaFim.includes("Invalid")) horaFim = "";

      // Adiciona :00 se a hora não tiver segundos
      const formatTime = (time: string) => {
        if (!time) return "00:00:00";
        if (time.length === 5) return `${time}:00`; // HH:mm → HH:mm:00
        return time;
      };

      const horaInicioFormatted = formatTime(horaInicio);
      const startLocalIso = `${dataInicio}T${horaInicioFormatted}`;

      const startDt = DateTime.fromISO(startLocalIso, { zone });

      if (!startDt.isValid) {
        setError("dataInicio", {
          type: "manual",
          message: `Data de início inválida: ${startLocalIso}`,
        });
        return;
      }

      const startUtcIso = startDt.toUTC().toISO();

      let endUtcIso: string | null = null;

      if (dataFim) {
        const horaFimFormatted = formatTime(horaFim);
        const endLocalIso = `${dataFim}T${horaFimFormatted}`;

        const endDt = DateTime.fromISO(endLocalIso, { zone });

        if (!endDt.isValid) {
          setError("dataFim", {
            type: "manual",
            message: `Data de fim inválida: ${endLocalIso}`,
          });
          return;
        }

        if (endDt < startDt) {
          setError("dataFim", {
            type: "manual",
            message: "Fim deve ser posterior ou igual ao Início",
          });
          return;
        }

        endUtcIso = endDt.toUTC().toISO();
      }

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
      setError("titulo", {
        type: "manual",
        message: "Erro ao processar formulário",
      });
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
          {errors.dataInicio && (
            <span className={styles.error}>{errors.dataInicio.message}</span>
          )}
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
          {errors.dataFim && (
            <span className={styles.error}>{errors.dataFim.message}</span>
          )}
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