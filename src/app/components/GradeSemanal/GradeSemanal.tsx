"use client";

import { useEffect, useRef, useState } from "react";
import {
  type CompromissoRotina,
  type DiaSemana,
  gerarSlots,
  NOMES_DIA,
  toMinutos,
} from "@/app/utils/rotina.utils";
import CompromissoBloco from "../CompromissoBloco/CompromissoBloco";
import styles from "./GradeSemanal.module.scss";

interface SlotSelecionado {
  diaSemana: DiaSemana;
  horaInicio: string;
}

interface GradeSemanalProps {
  compromissos: CompromissoRotina[];
  onSlotClick: (slot: SlotSelecionado) => void;
  onCompromissoClick: (compromisso: CompromissoRotina) => void;
  previewSlot?: (SlotSelecionado & { horaFim: string }) | null;
}

const SLOTS = gerarSlots(6, 22); // 06:00 → 21:30, slots de 30 em 30 min
const ALTURA_SLOT = 32; // px por slot de 30min → 1h = 64px
const DIAS: DiaSemana[] = [1, 2, 3, 4, 5, 6, 0]; // Seg a Dom

export default function GradeSemanal({
  compromissos,
  onSlotClick,
  onCompromissoClick,
  previewSlot,
}: GradeSemanalProps) {
  const [hover, setHover] = useState<string | null>(null);
  const [canScrollTop, setCanScrollTop] = useState(false);
  const [canScrollBottom, setCanScrollBottom] = useState(false);
  const corpoRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const elemento = corpoRef.current;
    if (!elemento) return;

    const atualizarIndicadores = () => {
      const { scrollTop, scrollHeight, clientHeight } = elemento;
      setCanScrollTop(scrollTop > 0);
      setCanScrollBottom(scrollTop + clientHeight < scrollHeight - 1);
    };

    atualizarIndicadores();
    elemento.addEventListener("scroll", atualizarIndicadores, { passive: true });
    window.addEventListener("resize", atualizarIndicadores);

    return () => {
      elemento.removeEventListener("scroll", atualizarIndicadores);
      window.removeEventListener("resize", atualizarIndicadores);
    };
  }, []);

  function posicaoBloco(horaInicio: string, horaFim: string) {
    const inicioGrade = toMinutos(SLOTS[0]); // 06:00 = 360min
    const top = ((toMinutos(horaInicio) - inicioGrade) / 30) * ALTURA_SLOT;
    const height =
      ((toMinutos(horaFim) - toMinutos(horaInicio)) / 30) * ALTURA_SLOT;
    return { top, height: Math.max(height, ALTURA_SLOT) };
  }

  return (
    <div className={styles.wrapper}>
      {/* Cabeçalho dos dias */}
      <div className={styles.header}>
        <div className={styles.headerHora} /> {/* espaço da coluna de horas */}
        {DIAS.map((dia) => (
          <div key={dia} className={styles.headerDia}>
            {NOMES_DIA[dia]}
          </div>
        ))}
      </div>

      {/* Corpo da grade */}
      <div className={styles.corpoWrapper}>
        {canScrollTop && <div className={styles.fadeTop} />}
        <div className={styles.corpo} ref={corpoRef}>
        {/* Coluna de horas */}
        <div className={styles.colunaHoras}>
          {SLOTS.map((slot) => (
            <div key={slot} className={styles.slotHora}>
              {slot.endsWith(":00") ? slot : ""}
            </div>
          ))}
        </div>

        {/* Colunas dos dias */}
        {DIAS.map((dia) => {
          const doDia = compromissos.filter((c) => c.diaSemana === dia);

          return (
            <div key={dia} className={styles.colunaDia}>
              {/* Slots clicáveis */}
              {SLOTS.map((slot) => {
                const key = `${dia}-${slot}`;
                return (
                  <div
                    key={slot}
                    className={`${styles.slot} ${
                      hover === key ? styles.slotHover : ""
                    }`}
                    style={{ height: ALTURA_SLOT }}
                    onMouseEnter={() => setHover(key)}
                    onMouseLeave={() => setHover(null)}
                    onClick={() =>
                      onSlotClick({ diaSemana: dia, horaInicio: slot })
                    }
                  />
                );
              })}

              {/* Blocos de compromissos */}
              {doDia.map((c) => {
                const { top, height } = posicaoBloco(c.horaInicio, c.horaFim);
                return (
                  <CompromissoBloco
                    key={c.id}
                    compromisso={c}
                    top={top}
                    height={height}
                    onClick={() => onCompromissoClick(c)}
                  />
                );
              })}

              {/* Preview do novo compromisso */}
              {previewSlot?.diaSemana === dia && (
                <div
                  className={styles.preview}
                  style={{
                    top: posicaoBloco(
                      previewSlot.horaInicio,
                      previewSlot.horaFim,
                    ).top,
                    height: posicaoBloco(
                      previewSlot.horaInicio,
                      previewSlot.horaFim,
                    ).height,
                  }}
                />
              )}
            </div>
          );
        })}
        </div>
        {canScrollBottom && <div className={styles.fadeBottom} />}
      </div>
    </div>
  );
}
