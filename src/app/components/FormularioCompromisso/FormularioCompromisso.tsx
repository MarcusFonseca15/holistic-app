"use client";

import { useEffect, useState } from "react";
import { DateTime } from "luxon";
import {
  type CompromissoRotina,
  toMinutos,
} from "@/app/utils/rotina.utils";
import styles from "./FormularioCompromisso.module.scss";

type TipoCompromisso = "TAREFA" | "EVENTO";

interface FormularioCompromissoProps {
  /** Hora de início no formato HH:mm */
  horaInicio?: string;
  /** Hora de fim no formato HH:mm */
  horaFim?: string;
  /** Zona de tempo padrão */
  defaultZone?: string;
  /** Callback quando compromisso é criado/atualizado */
  onCreated?: (data: any) => void;
  /** Callback para cancelar */
  onCancel?: () => void;
  /** Dia da semana (0-6, onde 0=domingo) */
  diaSemana?: number;
  /** Compromisso sendo editado */
  compromissoEdicao?: CompromissoRotina | null;
  /** Compromissos existentes para verificar colisões */
  compromissos?: CompromissoRotina[];
}

export default function FormularioCompromisso({
  horaInicio: propHoraInicio,
  horaFim: propHoraFim,
  defaultZone = Intl.DateTimeFormat().resolvedOptions().timeZone,
  onCreated,
  onCancel,
  diaSemana: propDiaSemana,
  compromissoEdicao,
  compromissos = [],
}: FormularioCompromissoProps) {
  const [tipo, setTipo] = useState<TipoCompromisso>("TAREFA");
  const [titulo, setTitulo] = useState("");
  const [horaInicio, setHoraInicio] = useState("");
  const [horaFim, setHoraFim] = useState("");
  const [diaSemana, setDiaSemana] = useState<number | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState("");

  const isEditing = Boolean(compromissoEdicao);

  function encontrarConflitos() {
    if (!diaSemana || !horaInicio || !horaFim || !compromissos.length) {
      return [];
    }

    const inicio = toMinutos(horaInicio);
    const fim = toMinutos(horaFim);

    if (fim <= inicio) {
      return [];
    }

    return compromissos.filter((compromisso) => {
      if (compromisso.id === compromissoEdicao?.id) return false;
      if (compromisso.diaSemana !== diaSemana) return false;

      const conflitoInicio = toMinutos(compromisso.horaInicio);
      const conflitoFim = toMinutos(compromisso.horaFim);
      return inicio < conflitoFim && fim > conflitoInicio;
    });
  }

  const conflitos = encontrarConflitos();

  useEffect(() => {
    if (compromissoEdicao) {
      setTipo(compromissoEdicao.tipo);
      setTitulo(compromissoEdicao.titulo);
      setHoraInicio(compromissoEdicao.horaInicio);
      setHoraFim(compromissoEdicao.horaFim);
      setDiaSemana(compromissoEdicao.diaSemana);
      setErro("");
      return;
    }

    if (propHoraInicio) {
      setHoraInicio(propHoraInicio);
    }
    if (propHoraFim) {
      setHoraFim(propHoraFim);
    }
    if (propDiaSemana !== undefined) {
      setDiaSemana(propDiaSemana);
    }

    if (!propHoraInicio || !propHoraFim) {
      setTitulo("");
      setErro("");
      setTipo("TAREFA");
    }
  }, [compromissoEdicao, propHoraInicio, propHoraFim, propDiaSemana]);

  function resetForm() {
    setTitulo("");
    setHoraInicio("");
    setHoraFim("");
    setDiaSemana(undefined);
    setTipo("TAREFA");
    setErro("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErro("");

    if (!titulo.trim()) {
      setErro("Título é obrigatório");
      return;
    }

    if (!horaInicio) {
      setErro("Hora de início é obrigatória");
      return;
    }

    if (!horaFim) {
      setErro("Hora de fim é obrigatória");
      return;
    }

    const conflitosAtuais = encontrarConflitos();
    if (conflitosAtuais.length > 0) {
      const titulos = conflitosAtuais.map((item) => `"${item.titulo}"`).join(", ");
      setErro(`Conflito de horário com ${titulos}. Escolha outro intervalo.`);
      return;
    }

    setLoading(true);

    try {
      const hoje = DateTime.now().setZone(defaultZone);

      let dataBase = hoje;
      if (diaSemana !== undefined) {
        const diaAtual = hoje.weekday === 7 ? 0 : hoje.weekday;
        let diasAjuste = diaSemana - diaAtual;
        if (diasAjuste < 0) {
          diasAjuste += 7;
        }
        dataBase = hoje.plus({ days: diasAjuste });
      }

      const dataIso = dataBase.toISODate();
      const inicioLocalIso = `${dataIso}T${horaInicio}:00`;
      const fimLocalIso = `${dataIso}T${horaFim}:00`;

      const inicioUtc = DateTime.fromISO(inicioLocalIso, { zone: defaultZone })
        .toUTC()
        .toISO({ suppressMilliseconds: false });
      const fimUtc = DateTime.fromISO(fimLocalIso, { zone: defaultZone })
        .toUTC()
        .toISO({ suppressMilliseconds: false });

      let payload: Record<string, unknown>;

      if (tipo === "TAREFA") {
        payload = {
          titulo,
          descricao: "",
          inicioPrevisto: inicioUtc,
          fimPrevisto: fimUtc,
          prioridade: "NORMAL",
          ajusteAutomatico: false,
          eRotina: true,
          frequencia: "NENHUMA",
        };
      } else {
        payload = {
          titulo,
          descricao: "",
          dataInicio: inicioUtc,
          dataFim: fimUtc,
          eRotina: true,
          local: "",
          frequencia: "NENHUMA",
        };
      }

      const endpoint =
        tipo === "TAREFA"
          ? isEditing
            ? `/api/tarefas/${compromissoEdicao?.id}`
            : "/api/tarefas"
          : isEditing
            ? `/api/eventos/${compromissoEdicao?.id}`
            : "/api/eventos";

      const method = isEditing ? "PUT" : "POST";
      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(
          errorText || `Erro ao ${isEditing ? "atualizar" : "criar"} ${tipo.toLowerCase()}`,
        );
      }

      await res.json();
      resetForm();
      onCreated?.(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro desconhecido";
      setErro(message);
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete() {
    if (!compromissoEdicao) return;

    const confirmar = window.confirm(`Excluir o compromisso "${compromissoEdicao.titulo}"?`);
    if (!confirmar) return;

    setLoading(true);
    setErro("");

    try {
      const endpoint =
        compromissoEdicao.tipo === "TAREFA"
          ? `/api/tarefas/${compromissoEdicao.id}`
          : `/api/eventos/${compromissoEdicao.id}`;

      const res = await fetch(endpoint, { method: "DELETE" });
      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(errorText || "Erro ao excluir o compromisso");
      }

      resetForm();
      onCreated?.(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro desconhecido";
      setErro(message);
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  function handleCancel() {
    resetForm();
    onCancel?.();
  }

  return (
    <form onSubmit={handleSubmit} className={styles.formulario}>
      <h2 className={styles.titulo}>
        {horaInicio && horaFim
          ? isEditing
            ? "Editar compromisso"
            : "Novo compromisso"
          : "Selecione um horário"}
      </h2>

      {horaInicio && horaFim && (
        <>
          <div className={styles.switchTipo}>
            <button
              type="button"
              className={`${styles.switchBtn} ${tipo === "TAREFA" ? styles.ativo : ""}`}
              onClick={() => setTipo("TAREFA")}
            >
              Tarefa
            </button>
            <button
              type="button"
              className={`${styles.switchBtn} ${tipo === "EVENTO" ? styles.ativo : ""}`}
              onClick={() => setTipo("EVENTO")}
            >
              Evento
            </button>
          </div>

          <div className={styles.campo}>
            <label className={styles.label}>Título</label>
            <input
              className={styles.input}
              type="text"
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              placeholder="Nome do compromisso"
              autoFocus
            />
          </div>

          <div className={styles.camposHora}>
            <div className={styles.campo}>
              <label className={styles.label}>Início</label>
              <input
                className={styles.input}
                type="time"
                value={horaInicio}
                onChange={(e) => setHoraInicio(e.target.value)}
              />
            </div>
            <div className={styles.campo}>
              <label className={styles.label}>Fim</label>
              <input
                className={styles.input}
                type="time"
                value={horaFim}
                onChange={(e) => setHoraFim(e.target.value)}
              />
            </div>
          </div>

          {erro && <div className={styles.erro}>{erro}</div>}
          {conflitos.length > 0 && !erro && (
            <div className={styles.erro}>
              Conflito de horário com {conflitos.map((item) => `"${item.titulo}"`).join(", ")}. Escolha outro intervalo.
            </div>
          )}

          <div className={styles.acoes}>
            <button
              type="submit"
              className={styles.btnSalvar}
              disabled={loading || !titulo.trim() || conflitos.length > 0}
            >
              {loading ? "Salvando..." : isEditing ? "Salvar alterações" : "Salvar compromisso"}
            </button>
            <button
              type="button"
              className={styles.btnCancelar}
              onClick={handleCancel}
            >
              {isEditing ? "Cancelar edição" : "Cancelar"}
            </button>
            {isEditing && (
              <button
                type="button"
                className={styles.btnExcluir}
                onClick={handleDelete}
                disabled={loading}
              >
                {loading ? "Excluindo..." : "Excluir compromisso"}
              </button>
            )}
          </div>
        </>
      )}

      {!horaInicio && !horaFim && (
        <p className={styles.dica}>
          Clique em qualquer célula da grade para adicionar um compromisso
          naquele horário.
        </p>
      )}
    </form>
  );
}
