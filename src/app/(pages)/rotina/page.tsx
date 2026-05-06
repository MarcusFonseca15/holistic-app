"use client";

import { useEffect, useState } from "react";

import styles from "./rotina.module.scss";
import Header from "@/app/components/Header/Header";
import GradeSemanal from "@/app/components/GradeSemanal/GradeSemanal";
import ModalColisao from "@/app/components/ModalColisao/ModalColisao";
import {
  type CompromissoRotina,
  type DiaSemana,
  toHora,
  toMinutos,
} from "@/app/utils/rotina.utils";

interface SlotSelecionado {
  diaSemana: DiaSemana;
  horaInicio: string;
  horaFim: string;
}

export default function RotinaPage() {
  const [compromissos, setCompromissos] = useState<CompromissoRotina[]>([]);
  const [previewSlot, setPreviewSlot] = useState<SlotSelecionado | null>(null);
  const [colisao, setColisao] = useState<CompromissoRotina[] | null>(null);
  const [pendente, setPendente] = useState<SlotSelecionado | null>(null);
  const [carregando, setCarregando] = useState(false);

  // Formulário de novo compromisso
  const [titulo, setTitulo] = useState("");
  const [horaInicio, setHoraInicio] = useState("");
  const [horaFim, setHoraFim] = useState("");
  const [tipo, setTipo] = useState<"TAREFA" | "EVENTO">("TAREFA");

  useEffect(() => {
    carregarRotina();
  }, []);

  async function carregarRotina() {
    const res = await fetch("/api/rotina");
    if (res.ok) setCompromissos(await res.json());
  }

  function handleSlotClick(slot: { diaSemana: DiaSemana; horaInicio: string }) {
    const fim = toHora(toMinutos(slot.horaInicio) + 60); // default 1h
    const novoSlot = { ...slot, horaFim: fim };
    setPreviewSlot(novoSlot);
    setHoraInicio(slot.horaInicio);
    setHoraFim(fim);
  }

  async function handleSalvar() {
    if (!previewSlot || !titulo.trim()) return;
    setCarregando(true);

    const slot = { diaSemana: previewSlot.diaSemana, horaInicio, horaFim };

    // 1. Verificar colisão
    const resCol = await fetch("/api/rotina/colisao", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(slot),
    });
    const dadosCol = await resCol.json();

    if (dadosCol.temColisao) {
      setColisao(dadosCol.comprometidos);
      setPendente(slot);
      setCarregando(false);
      return;
    }

    // 2. Sem colisão — salvar diretamente
    await salvarCompromisso(slot);
    setCarregando(false);
  }

  async function salvarCompromisso(slot: SlotSelecionado) {
    const endpoint = tipo === "TAREFA" ? "/api/tarefas" : "/api/eventos";
    await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        titulo,
        eRotina: true,
        inicioPrevisto: slot.horaInicio, // o service vai montar o DateTime
        fimPrevisto: slot.horaFim,
      }),
    });
    resetFormulario();
    await carregarRotina();
  }

  async function handleSubstituir() {
    if (!pendente || !colisao) return;
    setCarregando(true);
    await fetch("/api/rotina/empurrar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...pendente, substituirId: colisao[0].id }),
    });
    await salvarCompromisso(pendente);
    setColisao(null);
    setPendente(null);
    setCarregando(false);
  }

  async function handleEmpurrar() {
    if (!pendente) return;
    setCarregando(true);
    const res = await fetch("/api/rotina/empurrar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(pendente),
    });
    const dados = await res.json();
    if (dados.semEspaco) {
      alert(
        "Não há espaço para empurrar os compromissos. Tente substituir ou escolha outro horário.",
      );
      setCarregando(false);
      return;
    }
    await salvarCompromisso(pendente);
    setColisao(null);
    setPendente(null);
    setCarregando(false);
  }

  function resetFormulario() {
    setTitulo("");
    setHoraInicio("");
    setHoraFim("");
    setPreviewSlot(null);
    setPendente(null);
  }

  // Atualiza preview quando horas mudam manualmente
  function handleHoraChange(campo: "inicio" | "fim", valor: string) {
    if (campo === "inicio") {
      setHoraInicio(valor);
      if (previewSlot) setPreviewSlot({ ...previewSlot, horaInicio: valor });
    } else {
      setHoraFim(valor);
      if (previewSlot) setPreviewSlot({ ...previewSlot, horaFim: valor });
    }
  }

  return (
    <>
      <Header showAuth showHome variant="transparent" />
      <main className={styles.main}>
        <div className={styles.layout}>
          {/* Grade semanal */}
          <section className={styles.gradeWrapper}>
            <h1 className={styles.titulo}>Modo Rotina</h1>
            <GradeSemanal
              compromissos={compromissos}
              onSlotClick={handleSlotClick}
              onCompromissoClick={(c) => console.log("editar", c)} // TODO: abrir edição
              previewSlot={previewSlot}
            />
          </section>

          {/* Formulário lateral */}
          <aside className={styles.formulario}>
            <h2 className={styles.formTitulo}>
              {previewSlot
                ? "Novo compromisso"
                : "Selecione um horário na grade"}
            </h2>

            {previewSlot && (
              <>
                <div className={styles.switchTipo}>
                  <button
                    className={`${styles.switchBtn} ${
                      tipo === "TAREFA" ? styles.ativo : ""
                    }`}
                    onClick={() => setTipo("TAREFA")}
                  >
                    Tarefa
                  </button>
                  <button
                    className={`${styles.switchBtn} ${
                      tipo === "EVENTO" ? styles.ativo : ""
                    }`}
                    onClick={() => setTipo("EVENTO")}
                  >
                    Evento
                  </button>
                </div>

                <div className={styles.campo}>
                  <label className={styles.label}>Título</label>
                  <input
                    className={styles.input}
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
                      onChange={(e) =>
                        handleHoraChange("inicio", e.target.value)
                      }
                    />
                  </div>
                  <div className={styles.campo}>
                    <label className={styles.label}>Fim</label>
                    <input
                      className={styles.input}
                      type="time"
                      value={horaFim}
                      onChange={(e) => handleHoraChange("fim", e.target.value)}
                    />
                  </div>
                </div>

                <div className={styles.acoes}>
                  <button
                    className={styles.btnSalvar}
                    onClick={handleSalvar}
                    disabled={carregando || !titulo.trim()}
                  >
                    {carregando ? "Salvando..." : "Salvar compromisso"}
                  </button>
                  <button
                    className={styles.btnCancelar}
                    onClick={resetFormulario}
                  >
                    Cancelar
                  </button>
                </div>
              </>
            )}

            {!previewSlot && (
              <p className={styles.dica}>
                Clique em qualquer célula da grade para adicionar um compromisso
                naquele horário.
              </p>
            )}
          </aside>
        </div>

        {/* Modal de colisão */}
        {colisao && (
          <ModalColisao
            comprometidos={colisao}
            onSubstituir={handleSubstituir}
            onEmpurrar={handleEmpurrar}
            onCancelar={() => {
              setColisao(null);
              setPendente(null);
            }}
            carregando={carregando}
          />
        )}
      </main>
    </>
  );
}
