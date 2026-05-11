"use client";

import { useEffect, useRef } from "react";

/**
 * Desenha ondas sonoras em tempo real num <canvas>.
 *
 * @param stream  MediaStream ativo (null quando não está gravando)
 * @returns       ref para passar ao <canvas>
 *
 * Uso:
 *   const canvasRef = useWaveform(state.stream);
 *   <canvas ref={canvasRef} width={320} height={64} />
 */
export function useWaveform(stream: MediaStream | null) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef    = useRef<number | null>(null);
  const ctxRef    = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx2d = canvas.getContext("2d");
    if (!ctx2d) return;

    if (!stream) {
      // Para a animação e limpa o canvas
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      ctx2d.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    // Cria contexto de áudio e analyser
    const audioCtx = new AudioContext();
    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.75;

    const source = audioCtx.createMediaStreamSource(stream);
    source.connect(analyser);

    ctxRef.current    = audioCtx;
    analyserRef.current = analyser;

    const bufferLength = analyser.frequencyBinCount; // 128
    const dataArray    = new Uint8Array(bufferLength);

    const W = canvas.width;
    const H = canvas.height;
    const barW = Math.ceil(W / bufferLength);

    function draw() {
      rafRef.current = requestAnimationFrame(draw);
      analyser.getByteFrequencyData(dataArray);

      ctx2d!.clearRect(0, 0, W, H);

      for (let i = 0; i < bufferLength; i++) {
        const value  = dataArray[i] / 255; // 0–1
        const barH   = value * H;
        const x      = i * barW;
        const alpha  = 0.4 + value * 0.6;

        // Gradiente roxo → azul dependendo da intensidade
        const r = Math.round(100 + value * 80);
        const g = Math.round(80  + value * 40);
        const b = 255;

        ctx2d!.fillStyle = `rgba(${r},${g},${b},${alpha})`;
        ctx2d!.fillRect(x, H - barH, barW - 1, barH);
      }
    }

    draw();

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      audioCtx.close();
    };
  }, [stream]);

  return canvasRef;
}