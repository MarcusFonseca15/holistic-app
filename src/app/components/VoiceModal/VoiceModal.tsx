"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { DateTime } from "luxon";
import { useAudioRecorder } from "@/app/hooks/useAudioRecorder";
import { useWaveform } from "@/app/hooks/useWaveform";
import micIcon from "@/app/assets/mic.svg";
import styles from "./VoiceModal.module.scss";

interface ModalAudioProps {
  open: boolean;
  onFechar: () => void;
  onExecutarAcao?: (
    interpretacao: any,
    texto?: string,
    confirmarDelecao?: boolean,
  ) => Promise<any>;
}

export default function ModalAudio({ open, onFechar, onExecutarAcao }: ModalAudioProps) {
  const { state, iniciarGravacao, pararGravacao, resetar } = useAudioRecorder();
  const [deletePreview, setDeletePreview] = useState<any | null>(null);
  const [buscandoPreview, setBuscandoPreview] = useState(false);
  const [erroLocal, setErroLocal] = useState<string | null>(null);

  const canvasRef = useWaveform(state.stream);

  // Efeito para disparar automaticamente a busca do preview assim que a IA identificar "deletar"
  useEffect(() => {
    if (state.status === "done" && state.resultado?.acao === "deletar" && !deletePreview && !buscandoPreview && !erroLocal) {
      buscarPreviewAutomatico(state.resultado);
    }
  }, [state.status, state.resultado]);

  useEffect(() => {
    if (open) {
      iniciarGravacao();
    } else {
      fechar();
    }
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  function fechar() {
    setDeletePreview(null);
    setBuscandoPreview(false);
    setErroLocal(null);
    pararGravacao();
    resetar();
    onFechar();
  }

  async function buscarPreviewAutomatico(resultado: any) {
    setBuscandoPreview(true);
    setErroLocal(null);
    try {
      const retorno = await onExecutarAcao?.(resultado, state.texto ?? "", false);
      if (retorno?.preview) {
        setDeletePreview(retorno.preview);
      }
    } catch (err) {
      setErroLocal(err instanceof Error ? err.message : "Ocorreu um erro ao buscar itens na agenda.");
    } finally {
      setBuscandoPreview(false);
    }
  }

  async function confirmar(resultado: any) {
    if (!resultado) return fechar();
    setErroLocal(null);

    try {
      if (resultado.acao === "deletar" && deletePreview) {
        setBuscandoPreview(true);
        await onExecutarAcao?.(resultado, state.texto ?? "", true);
        fechar();
        return;
      }

      // Fluxo Padrão: Criação ou ações diretas
      await onExecutarAcao?.(resultado, state.texto ?? "", false);
      fechar();
    } catch (err) {
      setBuscandoPreview(false);
      setErroLocal(err instanceof Error ? err.message : "Ocorreu um erro ao processar o comando.");
    }
  }

  if (!open) return null;

  // Se a ação for deletar e ainda não temos o preview mapeado, mantemos o visual de carregamento
  const exibindoLoadingDelecao = state.resultado?.acao === "deletar" && !deletePreview;
  const mostrarLoadingGeral = state.status === "processing" || state.status === "interpretando" || buscandoPreview || exibindoLoadingDelecao;

  return (
    <div className={styles.overlay} onClick={fechar}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <button className={styles.btnFechar} onClick={fechar} aria-label="Fechar">✕</button>

        {/* ── GRAVANDO ── */}
        {state.status === "recording" && (
          <>
            <div className={styles.micIcon}>
              <Image src={micIcon} alt="Microfone" width={26} height={26} />
            </div>
            <p className={styles.titulo}>Gravando seu comando…</p>
            <canvas ref={canvasRef} className={styles.waveform} width={320} height={64} />
            <button className={styles.btnParar} onClick={pararGravacao}>⏹ Parar gravação</button>
          </>
        )}

        {/* ── TRANSCREVENDO / INTERPRETANDO / CARREGANDO PREVIEW ── */}
        {mostrarLoadingGeral && !erroLocal && (
          <>
            <div className={styles.spinner} />
            <p className={styles.titulo}>
              {state.status === "processing" && "Transcrevendo áudio…"}
              {state.status === "interpretando" && "Analisando comando com inteligência artificial…"}
              {(buscandoPreview || exibindoLoadingDelecao) && "Buscando dados na agenda…"}
            </p>
          </>
        )}

        {/* ── EXIBIÇÃO DE RESULTADO E INTERAÇÃO PRINCIPAL ── */}
        {state.status === "done" && state.resultado && !mostrarLoadingGeral && !erroLocal && (
            <>
              {state.resultado.acao === "deletar" && deletePreview ? (
                <p className={styles.titulo}>
                  🗑️ Deletar "{deletePreview.termo}"?
                </p>
              ) : (
                <p className={styles.titulo}>
                  {state.resultado.mensagemConfirmacao}
                </p>
              )}

              {/* Container de visualização do Preview */}
              {deletePreview && state.resultado.acao === "deletar" && (
                <div className={styles.deletePreview}>
                  {deletePreview.previews.map((preview: any) => {
                    const dataFormatada = DateTime.fromISO(preview.date).setLocale("pt-BR").toFormat("dd 'de' MMMM");
                    const totalItens = preview.tarefas.length + preview.eventos.length;
                    return (
                      <div key={preview.date} className={`${styles.previewItem} ${totalItens === 0 ? styles.vazio : ""}`}>
                        <strong>{dataFormatada}</strong>
                        <p>
                          {totalItens === 0 
                            ? "Nenhum item correspondente encontrado"
                            : `${preview.tarefas.length} tarefa(s), ${preview.eventos.length} evento(s)`
                          }
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className={styles.acoes}>
                <button className={styles.btnSecundario} onClick={() => { setDeletePreview(null); resetar(); iniciarGravacao(); }}>
                  Refazer comando
                </button>
                <button className={styles.btnPrimario} onClick={() => confirmar(state.resultado)}>
                  {deletePreview ? "Confirmar exclusão" : "Sim, prosseguir"}
                </button>
              </div>
            </>
        )}

        {/* ── TRATAMENTO DE ERROS ── */}
        {(state.status === "error" || erroLocal) && (
          <>
            <p className={styles.titulo}>Não foi possível executar</p>
            <p className={styles.erro}>{erroLocal || state.erro}</p>
            <div className={styles.acoes}>
              <button className={styles.btnSecundario} onClick={() => { setDeletePreview(null); setErroLocal(null); resetar(); iniciarGravacao(); }}>
                Tentar novamente
              </button>
              <button className={styles.btnPrimario} onClick={fechar}>Fechar</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}