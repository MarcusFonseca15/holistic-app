"use client";

import { useEffect, useState } from "react";

import styles from "./rotina.module.scss";
import Header from "@/app/components/Header/Header";
import VerticalMenu from "@/app/components/VerticalMenu/VerticalMenu";
import GradeSemanal from "@/app/components/GradeSemanal/GradeSemanal";
import FormularioCompromisso from "@/app/components/FormularioCompromisso/FormularioCompromisso";
import {
  type CompromissoRotina,
  type DiaSemana,
  toHora,
  toMinutos,
} from "@/app/utils/rotina.utils";

export default function RotinaPage() {
  const [compromissos, setCompromissos] = useState<CompromissoRotina[]>([]);
  const [diaSelecionado, setDiaSelecionado] = useState<DiaSemana | null>(null);
  const [horaInicio, setHoraInicio] = useState<string | null>(null);
  const [horaFim, setHoraFim] = useState<string | null>(null);
  const [compromissoEmEdicao, setCompromissoEmEdicao] =
    useState<CompromissoRotina | null>(null);

  useEffect(() => {
    carregarRotina();
  }, []);

  async function carregarRotina() {
    const res = await fetch("/api/rotina");
    if (res.ok) setCompromissos(await res.json());
  }

  function resetFormulario() {
    setCompromissoEmEdicao(null);
    setDiaSelecionado(null);
    setHoraInicio(null);
    setHoraFim(null);
  }

  function handleSlotClick(slot: { diaSemana: DiaSemana; horaInicio: string }) {
    setCompromissoEmEdicao(null);

    const horaSelecionadaMinutos = toMinutos(slot.horaInicio);
    const proximoSlot = toHora(Math.min(horaSelecionadaMinutos + 30, 22 * 60));

    if (diaSelecionado !== null && slot.diaSemana !== diaSelecionado) {
      setDiaSelecionado(slot.diaSemana);
      setHoraInicio(slot.horaInicio);
      setHoraFim(proximoSlot);
      return;
    }

    setDiaSelecionado(slot.diaSemana);

    if (!horaInicio || !horaFim || diaSelecionado !== slot.diaSemana) {
      setHoraInicio(slot.horaInicio);
      setHoraFim(proximoSlot);
      return;
    }

    const horaInicioMinutos = toMinutos(horaInicio);
    const horaFimMinutos = toMinutos(horaFim);
    const horaSelecionadaFimMinutos = Math.min(horaSelecionadaMinutos + 30, 22 * 60);

    if (horaSelecionadaMinutos < horaInicioMinutos) {
      setHoraInicio(slot.horaInicio);
    } else if (horaSelecionadaFimMinutos > horaFimMinutos) {
      setHoraFim(toHora(horaSelecionadaFimMinutos));
    }
  }

  function handleCompromissoClick(compromisso: CompromissoRotina) {
    setCompromissoEmEdicao(compromisso);
    setDiaSelecionado(compromisso.diaSemana);
    setHoraInicio(compromisso.horaInicio);
    setHoraFim(compromisso.horaFim);
  }

  return (
    <div className={styles.rotinaContainer}>
      <aside className={styles.rotinaMenu}>
        <VerticalMenu />
      </aside>

      <div className={styles.rotinaContent}>
      
        <main className={styles.rotinaMain}>
          <div className={styles.layout}>
            {/* Grade semanal */}
            <section className={styles.gradeWrapper}>
              <h1 className={styles.titulo}>Modo Rotina</h1>
              <GradeSemanal
                compromissos={compromissos}
                onSlotClick={handleSlotClick}
                onCompromissoClick={handleCompromissoClick}
                previewSlot={
                  !compromissoEmEdicao && horaInicio && horaFim && diaSelecionado !== null
                    ? { diaSemana: diaSelecionado, horaInicio, horaFim }
                    : undefined
                }
              />
            </section>

            {/* Formulário de compromisso */}
            <FormularioCompromisso
              horaInicio={horaInicio || undefined}
              horaFim={horaFim || undefined}
              diaSemana={diaSelecionado !== null ? diaSelecionado : undefined}
              compromissoEdicao={compromissoEmEdicao}
              compromissos={compromissos}
              onCreated={async () => {
                await carregarRotina();
                resetFormulario();
              }}
              onCancel={resetFormulario}
            />
          </div>
        </main>
      </div>
    </div>
  );
}
