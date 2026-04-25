import { type CompromissoRotina } from "@/app/utils/rotina.utils";

import styles from "./CompromissoBloco.module.scss";

interface CompromissoBlocoProps {
  compromisso: CompromissoRotina;
  top: number;
  height: number;
  onClick: () => void;
}

export default function CompromissoBloco({
  compromisso,
  top,
  height,
  onClick,
}: CompromissoBlocoProps) {
  return (
    <div
      className={`${styles.bloco} ${
        compromisso.tipo === "EVENTO" ? styles.evento : styles.tarefa
      }`}
      style={{ top, height, position: "absolute", left: 3, right: 3 }}
      onClick={onClick}
      title={`${compromisso.horaInicio} – ${compromisso.horaFim}`}
    >
      <span className={styles.titulo}>{compromisso.titulo}</span>
      {height >= 48 && (
        <span className={styles.horario}>
          {compromisso.horaInicio} – {compromisso.horaFim}
        </span>
      )}
    </div>
  );
}
