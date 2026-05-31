// src/app/hooks/useAudioRecorder.ts
"use client";

import { useCallback, useRef, useState } from "react";

export type RecorderStatus =
  | "idle"        // parado
  | "recording"   // gravando
  | "processing"  // enviando para Whisper
  | "done"        // transcrição pronta
  | "interpretando" // enviando para interpretação
  | "error";      // erro

export interface RecorderState {
  status: RecorderStatus;
  texto: string | null;
  resultado: any | null;
  erro: string | null;
  stream: MediaStream | null;
}

export function useAudioRecorder() {
  const [state, setState] = useState<RecorderState>({
    status: "idle",
    texto: null,
    resultado: null,
    erro: null,
    stream: null,
  });

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

  const iniciarGravacao = useCallback(async () => {
    setState({ status: "recording", texto: null, resultado: null, erro: null, stream: null });
    chunksRef.current = [];

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      setState((s) => ({ ...s, status: "recording", stream }));

      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
          ? "audio/webm;codecs=opus"
          : "audio/webm",
      });

      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      // ---------- Aqui ta dando erro nesse DIAAAAAAAAAAAAAAAAABO ------------
         mediaRecorder.onstop = async () => {
        streamRef.current?.getTracks().forEach((t) => t.stop());
        streamRef.current = null;

        const mimeType = mediaRecorderRef.current?.mimeType || "audio/webm";
        const ext = mimeType.includes("ogg") ? "ogg" : mimeType.includes("mp4") ? "mp4" : "webm";
        const blob = new Blob(chunksRef.current, { type: mimeType });

        setState((s) => ({ ...s, status: "processing", stream: null }));

        try {
    // Passo 1 — transcrição
    const formData = new FormData();
    formData.append("audio", blob, `audio.${ext}`);

    const resT = await fetch("/api/transcricao", { method: "POST", body: formData });
    const jsonT = await resT.json();

    if (!resT.ok) {
      setState({ status: "error", texto: null, resultado: null, erro: jsonT.error ?? "Erro na transcrição", stream: null });
      return;
    }

    const texto: string = jsonT.texto ?? "";
    setState((s) => ({ ...s, texto, status: "interpretando", stream: null }));

    // Passo 2 — interpretação
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const resI = await fetch("/api/interpretar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ texto, tz }),
    });
    const jsonI = await resI.json();

    if (!resI.ok) {
      setState({ status: "error", texto, resultado: null, erro: jsonI.error ?? "Erro na interpretação", stream: null });
      return;
    }

    setState({ status: "done", texto, resultado: jsonI, erro: null, stream: null });
  } catch (err) {
    setState({ status: "error", texto: null, resultado: null, erro: err instanceof Error ? err.message : "Erro de rede", stream: null });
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

      setState({ status: "error", texto: null, resultado: null, erro: mensagem, stream: null });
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
    streamRef.current = null;
    mediaRecorderRef.current = null;
    chunksRef.current = [];
    setState({ status: "idle", texto: null, resultado: null, erro: null, stream: null });
  }, []);

  return { state, iniciarGravacao, pararGravacao, resetar };
}