"use client";

import { type CompromissoRotina } from "@/app/utils/rotina.utils";
import styles from "./ModalColisao.module.scss";

interface ModalColisaoProps {
  comprometidos: CompromissoRotina[];
  onSubstituir: () => void;
  onEmpurrar: () => void;
  onCancelar: () => void;
  carregando?: boolean;
}

export default function ModalColisao({
  comprometidos,
  onSubstituir,
  onEmpurrar,
  onCancelar,
  carregando = false,
}: ModalColisaoProps) {
  return (
    <div className={styles.overlay} onClick={onCancelar}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <h2 className={styles.titulo}>Conflito de horário</h2>
        <p className={styles.descricao}>
          O horário escolhido conflita com{" "}
          {comprometidos.length === 1
            ? "um compromisso existente"
            : `${comprometidos.length} compromissos existentes`}
          :
        </p>

        <ul className={styles.lista}>
          {comprometidos.map((c) => (
            <li key={c.id} className={styles.item}>
              <span
                className={`${styles.badge} ${
                  c.tipo === "EVENTO" ? styles.evento : styles.tarefa
                }`}
              >
                {c.tipo === "EVENTO" ? "Evento" : "Tarefa"}
              </span>
              <span className={styles.itemTitulo}>{c.titulo}</span>
              <span className={styles.itemHorario}>
                {c.horaInicio} – {c.horaFim}
              </span>
            </li>
          ))}
        </ul>

        <div className={styles.acoes}>
          <button
            className={styles.btnSubstituir}
            onClick={onSubstituir}
            disabled={carregando}
          >
            Substituir
          </button>
          <button
            className={styles.btnEmpurrar}
            onClick={onEmpurrar}
            disabled={carregando}
          >
            Empurrar
          </button>
          <button
            className={styles.btnCancelar}
            onClick={onCancelar}
            disabled={carregando}
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
}
