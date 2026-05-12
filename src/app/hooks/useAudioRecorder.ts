"use client";

import { useRef, useState } from "react";

export type AudioStatus = "idle" | "recording" | "processing" | "done" | "error";

export interface AudioState {
  status: AudioStatus;
  texto: string | null;
  erro: string | null;
  /** stream ativo — exposto para o useWaveform */
  stream: MediaStream | null;
}

interface UseAudioRecorder {
  state: AudioState;
  iniciarGravacao: () => Promise<void>;
  pararGravacao: () => void;
  resetar: () => void;
}

const ESTADO_INICIAL: AudioState = {
  status: "idle",
  texto: null,
  erro: null,
  stream: null,
};

export function useAudioRecorder(): UseAudioRecorder {
  const [state, setState] = useState<AudioState>(ESTADO_INICIAL);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

  async function iniciarGravacao() {
    // limpa estado anterior mantendo o status como recording logo após obter stream
    setState({ status: "idle", texto: null, erro: null, stream: null });

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      // Escolhe o melhor formato suportado
      const mimeType = [
        "audio/webm;codecs=opus",
        "audio/webm",
        "audio/ogg;codecs=opus",
        "audio/mp4",
      ].find((t) => MediaRecorder.isTypeSupported(t)) ?? "";

      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      mediaRecorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        // Para as tracks do microfone
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;

        setState((prev) => ({ ...prev, status: "processing", stream: null }));

        await transcrever(chunksRef.current, mimeType || "audio/webm");
      };

      recorder.start(200); // coleta chunks a cada 200ms
      setState({ status: "recording", texto: null, erro: null, stream });
    } catch (err) {
      const msg =
        err instanceof DOMException && err.name === "NotAllowedError"
          ? "Permissão de microfone negada. Verifique as configurações do navegador."
          : "Não foi possível acessar o microfone.";

      setState({ status: "error", texto: null, erro: msg, stream: null });
    }
  }

  function pararGravacao() {
    if (mediaRecorderRef.current?.state === "recording") {
      mediaRecorderRef.current.stop();
    }
  }

  function resetar() {
    // Garante que qualquer stream ativo seja encerrado
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;

    if (mediaRecorderRef.current?.state === "recording") {
      mediaRecorderRef.current.stop();
    }
    mediaRecorderRef.current = null;
    chunksRef.current = [];

    setState(ESTADO_INICIAL);
  }

  async function transcrever(chunks: Blob[], mimeType: string) {
    try {
      // Deriva extensão a partir do mimeType para o Whisper reconhecer o formato
      const ext = mimeType.includes("ogg")
        ? "ogg"
        : mimeType.includes("mp4")
          ? "mp4"
          : "webm";

      const blob = new Blob(chunks, { type: mimeType });
      const arquivo = new File([blob], `audio.${ext}`, { type: mimeType });

      const formData = new FormData();
      formData.append("audio", arquivo);

      const res = await fetch("/api/transcricao", {
        method: "POST",
        body: formData,
      });

      const json = await res.json();

      if (!res.ok) {
        throw new Error(json.error ?? `Erro ${res.status}`);
      }

      setState({ status: "done", texto: json.texto ?? "", erro: null, stream: null });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro ao transcrever.";
      setState({ status: "error", texto: null, erro: msg, stream: null });
    }
  }

  return { state, iniciarGravacao, pararGravacao, resetar };
}