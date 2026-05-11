import { headers } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import { auth } from "@/lib/auth";
import Groq from "groq-sdk";

if (!process.env.GROQ_API_KEY) {
  console.warn("GROQ_API_KEY não está configurada");
}

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

export async function POST(req: NextRequest) {
  const sessao = await auth.api.getSession({ headers: await headers() });
  if (!sessao) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const arquivo = formData.get("audio") as File | null;

    if (!arquivo) {
      return NextResponse.json({ error: "Arquivo de áudio não enviado." }, { status: 400 });
    }

    console.log(`[transcricao] Processando arquivo: ${arquivo.name} (${arquivo.size} bytes, tipo: ${arquivo.type})`);

    // Groq Whisper - modelo correto e timeout adequado
    const transcricao = await groq.audio.transcriptions.create(
      {
        file: arquivo,
        model: "whisper-large-v3-turbo",
        language: "pt",
      },
      { timeout: 60 * 1000 } // 60 segundos de timeout
    );

    // Extrai o campo de texto da resposta do Groq
    const textoTranscrito = typeof transcricao === 'string' 
      ? transcricao 
      : (transcricao as any).text || '';
    
    console.log(`[transcricao] Sucesso: ${textoTranscrito}`);
    return NextResponse.json({ texto: textoTranscrito });
  } catch (err) {
    const erro = err instanceof Error ? err.message : String(err);
    console.error("[transcricao] Erro detalhado:", {
      mensagem: erro,
      tipo: err instanceof Error ? err.constructor.name : typeof err,
      stack: err instanceof Error ? err.stack : undefined,
    });
    return NextResponse.json(
      { error: `Erro ao transcrever áudio: ${erro}` },
      { status: 500 }
    );
  }
}