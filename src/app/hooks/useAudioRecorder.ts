// src/app/hooks/useAudioRecorder.ts
"use client";

import { useCallback, useRef, useState } from "react";

export type RecorderStatus =
  | "idle"        // parado
  | "recording"   // gravando
  | "processing"  // enviando para Whisper
  | "done"        // transcrição pronta
  | "error";      // erro

export interface RecorderState {
  status: RecorderStatus;
  texto: string | null;
  erro: string | null;
}

export function useAudioRecorder() {
  const [state, setState] = useState<RecorderState>({
    status: "idle",
    texto: null,
    erro: null,
  });

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

  const iniciarGravacao = useCallback(async () => {
    setState({ status: "recording", texto: null, erro: null });
    chunksRef.current = [];

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
          ? "audio/webm;codecs=opus"
          : "audio/webm",
      });

      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        // Para todas as tracks para liberar o microfone
        streamRef.current?.getTracks().forEach((t) => t.stop());

        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        setState((s) => ({ ...s, status: "processing" }));

        try {
          const formData = new FormData();
          formData.append("audio", blob);

          const res = await fetch("/api/audio/transcribe", {
            method: "POST",
            body: formData,
          });

          const json = await res.json();

          if (!res.ok) {
            setState({ status: "error", texto: null, erro: json.error ?? "Erro na transcrição" });
            return;
          }

          setState({ status: "done", texto: json.texto, erro: null });
        } catch (err) {
          setState({
            status: "error",
            texto: null,
            erro: err instanceof Error ? err.message : "Erro de rede",
          });
        }
      };

      // Coleta dados a cada 250ms para ter chunks menores
      mediaRecorder.start(250);
    } catch (err) {
      const mensagem =
        err instanceof Error && err.name === "NotAllowedError"
          ? "Permissão de microfone negada."
          : err instanceof Error
            ? err.message
            : "Erro ao acessar microfone";

      setState({ status: "error", texto: null, erro: mensagem });
    }
  }, []);

  const pararGravacao = useCallback(() => {
    if (mediaRecorderRef.current?.state === "recording") {
      mediaRecorderRef.current.stop();
    }
  }, []);

  const resetar = useCallback(() => {
    // Garante que o microfone foi liberado
    streamRef.current?.getTracks().forEach((t) => t.stop());
    mediaRecorderRef.current = null;
    chunksRef.current = [];
    setState({ status: "idle", texto: null, erro: null });
  }, []);

  return { state, iniciarGravacao, pararGravacao, resetar };
}