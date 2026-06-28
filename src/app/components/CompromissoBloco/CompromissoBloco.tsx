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
  // Se o compromisso tem cor customizada, aplica via inline style; caso contrário, usa as classes CSS padrão
  const hasCustomColor = !!compromisso.cor;
  const inlineStyle: React.CSSProperties = {
    top,
    height,
    position: "absolute",
    left: 3,
    right: 3,
    ...(hasCustomColor && {
      background: `linear-gradient(135deg, ${compromisso.cor}, ${compromisso.cor}cc)`,
      color: "#fff",
    }),
  };

  return (
    <div
      className={`${styles.bloco} ${
        !hasCustomColor
          ? compromisso.tipo === "EVENTO"
            ? styles.evento
            : styles.tarefa
          : ""
      }`}
      style={inlineStyle}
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
