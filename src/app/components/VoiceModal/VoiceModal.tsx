"use client";

import { useEffect } from "react";
import Image from "next/image";

import { useAudioRecorder } from "@/app/hooks/useAudioRecorder";
import { useWaveform } from "@/app/hooks/useWaveform";
import micIcon from "@/app/assets/mic.svg";
import styles from "./VoiceModal.module.scss";

interface ModalAudioProps {
  open: boolean;
  onFechar: () => void;
  onExecutarAcao?: (interpretacao: any) => Promise<void>;
}

export default function ModalAudio({ open, onFechar, onExecutarAcao }: ModalAudioProps) {
  const { state, iniciarGravacao, pararGravacao, resetar } = useAudioRecorder();

  // Passa o stream ativo (ou null) — o hook cuida de ligar/desligar o AnalyserNode
  const canvasRef = useWaveform(state.stream);

  // Inicia gravação automaticamente ao abrir; reseta ao fechar
  useEffect(() => {
    if (open) {
      iniciarGravacao();
    } else {
      resetar();
    }
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  function fechar() {
    pararGravacao();
    resetar();
    onFechar();
  }

  async function confirmar(resultado: any) {
    if (!resultado || resultado.acao !== "criar") {
      fechar();
      return;
    }

    try {
      await onExecutarAcao?.(resultado);
      fechar();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Erro ao criar item");
    }
  }

  if (!open) return null;

  return (
    <div className={styles.overlay} onClick={fechar}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>

        <button className={styles.btnFechar} onClick={fechar} aria-label="Fechar">
          ✕
        </button>

        {/* ── GRAVANDO ── */}
        {state.status === "recording" && (
          <>
            <div className={styles.micIcon}>
              <Image src={micIcon} alt="Microfone" width={26} height={26} />
            </div>
            <p className={styles.titulo}>Gravando…</p>
            <canvas ref={canvasRef} className={styles.waveform} width={320} height={64} />
            <button className={styles.btnParar} onClick={pararGravacao}>
              ⏹ Parar
            </button>
          </>
        )}

        {/* ── PROCESSANDO ── */}
        {state.status === "processing" && (
          <>
            <div className={styles.spinner} />
            <p className={styles.titulo}>Transcrevendo…</p>
          </>
        )}

        {state.status === "interpretando" && (
  <>
    <div className={styles.spinner} />
    <p className={styles.titulo}>Interpretando comando…</p>
  </>
)}

        {state.status === "done" && state.resultado && (
          <>
            <p className={styles.titulo}>{state.resultado.mensagemConfirmacao}</p>
            <div className={styles.acoes}>
              <button className={styles.btnSecundario} onClick={() => { resetar(); iniciarGravacao(); }}>
                Não, ditar novamente
              </button>
              <button className={styles.btnPrimario} onClick={() => confirmar(state.resultado)}>
                Sim, criar
              </button>
            </div>
          </>
        )}

        {/* ── ERRO ── */}
        {state.status === "error" && (
          <>
            <p className={styles.titulo}>Erro na gravação</p>
            <p className={styles.erro}>{state.erro}</p>
            <div className={styles.acoes}>
              <button
                className={styles.btnSecundario}
                onClick={() => { resetar(); iniciarGravacao(); }}
              >
                Tentar novamente
              </button>
              <button className={styles.btnSecundario} onClick={fechar}>
                Fechar
              </button>
            </div>
          </>
        )}

      </div>
    </div>
  );
}