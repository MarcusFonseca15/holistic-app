"use client";

import { useState, useEffect } from "react";
import { DateTime } from "luxon";
import styles from "./FormularioCompromisso.module.scss";

type TipoCompromisso = "TAREFA" | "EVENTO";

interface FormularioCompromissoProps {
  /** Hora de início no formato HH:mm */
  horaInicio?: string;
  /** Hora de fim no formato HH:mm */
  horaFim?: string;
  /** Zona de tempo padrão */
  defaultZone?: string;
  /** Callback quando compromisso é criado */
  onCreated?: (data: any) => void;
  /** Callback para cancelar */
  onCancel?: () => void;
  /** Dia da semana (0-6, onde 0=domingo) */
  diaSemana?: number;
}

export default function FormularioCompromisso({
  horaInicio: propHoraInicio,
  horaFim: propHoraFim,
  defaultZone = Intl.DateTimeFormat().resolvedOptions().timeZone,
  onCreated,
  onCancel,
  diaSemana: propDiaSemana,
}: FormularioCompromissoProps) {
  const [tipo, setTipo] = useState<TipoCompromisso>("TAREFA");
  const [titulo, setTitulo] = useState("");
  const [horaInicio, setHoraInicio] = useState("");
  const [horaFim, setHoraFim] = useState("");
  const [diaSemana, setDiaSemana] = useState<number | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState("");

  // Sincronizar props com estado
  useEffect(() => {
    if (propHoraInicio) {
      setHoraInicio(propHoraInicio);
    }
    if (propHoraFim) {
      setHoraFim(propHoraFim);
    }
    if (propDiaSemana !== undefined) {
      setDiaSemana(propDiaSemana);
    }
  }, [propHoraInicio, propHoraFim, propDiaSemana]);

  // Limpar formulário quando não há seleção
  useEffect(() => {
    if (!propHoraInicio || !propHoraFim) {
      setTitulo("");
      setErro("");
      setTipo("TAREFA");
    }
  }, [propHoraInicio, propHoraFim]);

  const handleSubmit = async (e: React.FormEvent) => {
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

    setLoading(true);

    try {
      // Calcular data base (hoje na zona especificada)
      const hoje = DateTime.now().setZone(defaultZone);
      
      // Se há diaSemana, ajustar a data para aquele dia da semana
      let dataBase = hoje;
      if (diaSemana !== undefined) {
        const diaAtual = hoje.weekday === 7 ? 0 : hoje.weekday; // Luxon usa 1-7, converter para 0-6
        let diasAjuste = diaSemana - diaAtual;
        if (diasAjuste < 0) {
          diasAjuste += 7; // próxima semana
        } else if (diasAjuste === 0 && horaInicio < hoje.toFormat("HH:mm")) {
          // Se é hoje mas a hora já passou, ir para próxima semana
          // Na verdade, para rotina semanal, sempre usar a semana atual
          diasAjuste = 0;
        }
        dataBase = hoje.plus({ days: diasAjuste });
      }

      // Construir ISO strings no fuso horário local
      const dataIso = dataBase.toISODate();
      const inicioLocalIso = `${dataIso}T${horaInicio}:00`;
      const fimLocalIso = `${dataIso}T${horaFim}:00`;

      // Converter para UTC
      const inicioUtc = DateTime.fromISO(inicioLocalIso, { zone: defaultZone })
        .toUTC()
        .toISO({ suppressMilliseconds: false });
      const fimUtc = DateTime.fromISO(fimLocalIso, { zone: defaultZone })
        .toUTC()
        .toISO({ suppressMilliseconds: false });

      // Preparar payload baseado no tipo
      let payload: any;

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

      const endpoint = tipo === "TAREFA" ? "/api/tarefas" : "/api/eventos";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(errorText || `Erro ao criar ${tipo.toLowerCase()}`);
      }

      const created = await res.json();
      setTitulo("");
      setHoraInicio("");
      setHoraFim("");
      onCreated?.(created);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro desconhecido";
      setErro(message);
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className={styles.formulario}>
      <h2 className={styles.titulo}>
        {horaInicio && horaFim ? "Novo compromisso" : "Selecione um horário"}
      </h2>

      {horaInicio && horaFim && (
        <>
          {/* Seletor de tipo */}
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

          {/* Campo de título */}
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

          {/* Campos de hora */}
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

          {/* Mensagem de erro */}
          {erro && <div className={styles.erro}>{erro}</div>}

          {/* Botões */}
          <div className={styles.acoes}>
            <button
              type="submit"
              className={styles.btnSalvar}
              disabled={loading || !titulo.trim()}
            >
              {loading ? "Salvando..." : "Salvar compromisso"}
            </button>
            <button
              type="button"
              className={styles.btnCancelar}
              onClick={onCancel}
            >
              Cancelar
            </button>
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
