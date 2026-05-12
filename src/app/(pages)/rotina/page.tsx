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

  useEffect(() => {
    carregarRotina();
  }, []);

  async function carregarRotina() {
    const res = await fetch("/api/rotina");
    if (res.ok) setCompromissos(await res.json());
  }

  function handleSlotClick(slot: { diaSemana: DiaSemana; horaInicio: string }) {
    // Se clicou em um dia diferente, reseta e começa novo
    if (diaSelecionado !== null && slot.diaSemana !== diaSelecionado) {
      setDiaSelecionado(slot.diaSemana);
      setHoraInicio(slot.horaInicio);
      setHoraFim(null);
      return;
    }

    // Mesmo dia
    setDiaSelecionado(slot.diaSemana);

    // Se não há hora de início, marca como início
    if (!horaInicio) {
      setHoraInicio(slot.horaInicio);
      return;
    }

    // Se há hora de início, marca como fim
    const horaSelecionadaMinutos = toMinutos(slot.horaInicio);
    const horaInicioMinutos = toMinutos(horaInicio);

    // Se clicar em um horário anterior ao início, inverte
    if (horaSelecionadaMinutos < horaInicioMinutos) {
      setHoraInicio(slot.horaInicio);
      setHoraFim(horaInicio);
    } else {
      setHoraFim(slot.horaInicio);
    }
  }

  return (
    <div className={styles.rotinaContainer}>
      <aside className={styles.rotinaMenu}>
        <VerticalMenu />
      </aside>

      <div className={styles.rotinaContent}>
        <header className={styles.rotinaHeader}>
          <Header showAuth showHome variant="transparent" />
        </header>

        <main className={styles.rotinaMain}>
          <div className={styles.layout}>
            {/* Grade semanal */}
            <section className={styles.gradeWrapper}>
              <h1 className={styles.titulo}>Modo Rotina</h1>
              <GradeSemanal
                compromissos={compromissos}
                onSlotClick={handleSlotClick}
                onCompromissoClick={(c) => console.log("editar", c)} // TODO: abrir edição
                previewSlot={
                  horaInicio && horaFim && diaSelecionado !== null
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
              onCreated={async () => {
                setDiaSelecionado(null);
                setHoraInicio(null);
                setHoraFim(null);
                await carregarRotina();
              }}
              onCancel={() => {
                setDiaSelecionado(null);
                setHoraInicio(null);
                setHoraFim(null);
              }}
            />
          </div>
        </main>
      </div>
    </div>
  );
}
