import { headers } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import Groq from "groq-sdk";
import { DateTime } from "luxon";
import { z } from "zod";

import { auth } from "@/lib/auth";

if (!process.env.GROQ_API_KEY) {
  console.warn("[interpretar] GROQ_API_KEY não configurada");
}

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// ── Schema de saída da IA (validado antes de chegar ao frontend) ──────────────

const RespostaIASchema = z.discriminatedUnion("acao", [
  // Ação não suportada (deleção, edição, etc.)
  z.object({
    acao: z.literal("nao_suportada"),
    motivo: z.string(),
  }),
  // Comando ambíguo — sem título reconhecível
  z.object({
    acao: z.literal("ambiguo"),
    motivo: z.string(),
  }),
  // Criação de 1 ou mais itens (máx 5)
  z.object({
    acao: z.literal("criar"),
    itens: z
      .array(
        z.object({
          tipo: z.enum(["tarefa", "evento"]),
          confianca: z.enum(["alta", "media", "baixa"]),
          camposNaoReconhecidos: z.array(z.string()).default([]),
          titulo: z.string().min(1),
          descricao: z.string().optional(),
          // Tarefas
          inicioPrevisto: z.string().nullable().optional(),
          fimPrevisto: z.string().nullable().optional(),
          duracaoEstimadaEmMin: z.number().int().positive().optional(),
          prioridade: z.enum(["NORMAL", "BAIXA", "MEDIA", "ALTA"]).optional(),
          ajusteAutomatico: z.boolean().optional(),
          eRotina: z.boolean().optional(),
          frequencia: z
            .enum(["NENHUMA", "SEMANAL", "MENSAL", "ANUAL"])
            .optional(),
          subtarefas: z
            .array(z.object({ titulo: z.string() }))
            .max(3)
            .optional(),
          // Eventos
          dataInicio: z.string().nullable().optional(),
          dataFim: z.string().nullable().optional(),
          local: z.string().optional(),
        }),
      )
      .min(1)
      .max(5), // limite de segurança
  }),
  // Deleção por termo (máx 5 itens a partir de hoje)
  z.object({
    acao: z.literal("deletar"),
    termo: z.string().min(1),
    tipo: z.enum(["tarefa", "evento", "ambos"]),
  }),
]);

type RespostaIA = z.infer<typeof RespostaIASchema>;

// ── Função para normalizar e aplicar defaults ─────────────────────────────────

function normalizarResposta(resposta: RespostaIA, _agora: DateTime, _tz: string): RespostaIA {
  if (resposta.acao !== "criar") {
    return resposta;
  }

  const itensNormalizados = resposta.itens.map((item) => {
    // Cópia do item para modificar
    const itemAjustado = { ...item };

    if (item.tipo === "tarefa") {
      // ─── REGRA 1: Se tem inicioPrevisto e duração, calcular fimPrevisto ───
      if (
        itemAjustado.inicioPrevisto &&
        itemAjustado.duracaoEstimadaEmMin &&
        !itemAjustado.fimPrevisto
      ) {
        const inicio = DateTime.fromISO(itemAjustado.inicioPrevisto, { zone: "utc" });
        const fim = inicio.plus({ minutes: itemAjustado.duracaoEstimadaEmMin });
        itemAjustado.fimPrevisto = fim.toISO();
      }

      // ─── REGRA 2: Se tem inicioPrevisto mas SEM duração/fim, deixar fimPrevisto null ───
      if (itemAjustado.inicioPrevisto && !itemAjustado.duracaoEstimadaEmMin) {
        itemAjustado.fimPrevisto = null;
      }

      // ─── REGRA 3: Se tem SÓ duração sem inicioPrevisto, ignorar duração ───
      if (!itemAjustado.inicioPrevisto && itemAjustado.duracaoEstimadaEmMin) {
        itemAjustado.duracaoEstimadaEmMin = undefined;
      }
    } else if (item.tipo === "evento") {
      // ─── EVENTO: Se tem dataInicio mas SEM dataFim, somar 1 hora ───
      if (itemAjustado.dataInicio && !itemAjustado.dataFim) {
        const inicio = DateTime.fromISO(itemAjustado.dataInicio, { zone: "utc" });
        const fim = inicio.plus({ hours: 1 });
        itemAjustado.dataFim = fim.toISO();
      }

      // ─── EVENTO: Se tem duração, calcular dataFim ───
      if (
        itemAjustado.dataInicio &&
        itemAjustado.duracaoEstimadaEmMin &&
        !itemAjustado.dataFim
      ) {
        const inicio = DateTime.fromISO(itemAjustado.dataInicio, { zone: "utc" });
        const fim = inicio.plus({ minutes: itemAjustado.duracaoEstimadaEmMin });
        itemAjustado.dataFim = fim.toISO();
      }
    }

    return itemAjustado;
  });

  return {
    ...resposta,
    itens: itensNormalizados,
  };
}

// ── System prompt ─────────────────────────────────────────────────────────────

function montarSystemPrompt(agora: DateTime, tz: string): string {
  const diaSemana = agora.setLocale("pt-BR").toFormat("cccc");
  const dataFormatada = agora.toFormat("dd/MM/yyyy");
  const horaFormatada = agora.toFormat("HH:mm");
  const offsetUtc = agora.toFormat("ZZ");

  const amanha = agora.plus({ days: 1 });
  const dataAmanha = amanha.toFormat("dd/MM/yyyy");

  return `Você é um parser especializado de comandos de agenda pessoal em português. Seu trabalho é extrair informações ditadas e retornar estritamente um JSON válido no formato especificado.

CONTEXTO TEMPORAL (CRÍTICO)
Hoje: ${diaSemana}, ${dataFormatada} às ${horaFormatada} (Fuso: ${tz}, Offset: ${offsetUtc})
Amanhã: ${dataAmanha}

DIRETRIZES DE SAÍDA JSON
Você deve mapear os dados exatamente para estas chaves de propriedades:
- Use SEMPRE "titulo" para o nome do compromisso. NUNCA use "nome".
- Use SEMPRE "confianca" com os valores literais: "alta", "media" ou "baixa".
- Para EVENTOS (reunião, consulta, aula, cinema), mapeie para: "dataInicio" e "dataFim".
- Para TAREFAS (estudar, academia, comprar), mapeie para: "inicioPrevisto", "fimPrevisto" e "duracaoEstimadaEmMin".

REGRAS ABSOLUTAS:
1. HORÁRIOS: Converta para UTC ISO 8601 aplicando o fuso local do usuário com offset ${offsetUtc}. (Ex: 08:00 local da manhã do dia seguinte = 08:00 + 3h = 11:00 UTC -> "2026-06-02T11:00:00.000Z").
2. FIM/DURAÇÃO AUSENTE: Se o usuário não disser a hora final ou duração, deixe as chaves correspondentes de término ("dataFim" ou "fimPrevisto") como null. O sistema tratará isso no backend.
3. DELEÇÃO: Aceite apenas UM termo por vez. Múltiplas deleções geram "acao": "nao_suportada".
4. Retorne APENAS o objeto JSON puro. Sem blocos de código markdown (\`\`\`), sem texto explicativo.

EXEMPLO DE RETORNO PARA CRIAÇÃO:
Input: "Cria um evento amanhã chamado Reunião 8 Horas da Manhã."
Output:
{
  "acao": "criar",
  "itens": [
    {
      "tipo": "evento",
      "confianca": "alta",
      "camposNaoReconhecidos": [],
      "titulo": "Reunião 8 Horas da Manhã",
      "dataInicio": "2026-06-02T11:00:00.000Z",
      "dataFim": null
    }
  ]
}

EXEMPLO DE RETORNO PARA DELEÇÃO:
Input: "Apaga o compromisso da academia"
Output:
{
  "acao": "deletar",
  "termo": "academia",
  "tipo": "ambos"
}`;
}
// ── Handler ───────────────────────────────────────────────────────────────────

export async function POST(req: NextRequest) {
  const sessao = await auth.api.getSession({ headers: await headers() });
  if (!sessao) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const texto: string = body?.texto ?? "";
    const tz: string = body?.tz ?? "America/Sao_Paulo";

    if (!texto || typeof texto !== "string") {
      return NextResponse.json(
        { error: "Campo 'texto' obrigatório." },
        { status: 400 },
      );
    }

    // Limite de segurança: 500 caracteres (10s de fala ≈ 200-300 chars em pt-BR)
    const textoLimitado = texto.slice(0, 500);

    const agora = DateTime.now().setZone(tz);
    const systemPrompt = montarSystemPrompt(agora, tz);

    console.log(`[interpretar] Texto: "${textoLimitado}"`);

    const completion = await groq.chat.completions.create(
      {
        model: "llama-3.3-70b-versatile",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: textoLimitado },
        ],
        temperature: 0.1, // baixo para respostas determinísticas
        max_tokens: 1024,
        response_format: { type: "json_object" },
      },
      { timeout: 30_000 },
    );

    const conteudo = completion.choices[0]?.message?.content ?? "";
    console.log(`[interpretar] Resposta bruta: ${conteudo}`);

    // Parse e validação com Zod
    let jsonParsed: unknown;
    try {
      jsonParsed = JSON.parse(conteudo);
    } catch {
      console.error("[interpretar] Resposta não é JSON válido:", conteudo);
      return NextResponse.json(
        {
          error:
            "A IA não retornou um formato válido. Tente novamente ou use o formulário manual.",
        },
        { status: 422 },
      );
    }

    const validacao = RespostaIASchema.safeParse(jsonParsed);
    if (!validacao.success) {
      console.error(
        "[interpretar] Falha na validação Zod:",
        validacao.error.flatten(),
      );
      return NextResponse.json(
        {
          error:
            "A interpretação do comando falhou. Tente ser mais específico ou use o formulário.",
          detalhe: validacao.error.flatten(),
        },
        { status: 422 },
      );
    }

    let dadosInterpretados = validacao.data;
    
    // ─── NORMALIZAÇÃO: aplicar defaults e cálculos ───
    dadosInterpretados = normalizarResposta(dadosInterpretados, agora, tz);

    const mensagemConfirmacao = gerarMensagemConfirmacao(dadosInterpretados, tz);

    console.log(`[interpretar] Confirmação: ${mensagemConfirmacao}`);

    return NextResponse.json({
      ...dadosInterpretados,
      mensagemConfirmacao
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[interpretar] Erro:", msg);
    return NextResponse.json(
      { error: `Erro ao interpretar comando: ${msg}` },
      { status: 500 },
    );
  }
}



// ── Função auxiliar para gerar mensagem de confirmação ────────────────────────

function gerarMensagemConfirmacao(resposta: RespostaIA, tz: string): string {
  switch (resposta.acao) {
    case "nao_suportada":
      return `❌ ${resposta.motivo}`;

    case "ambiguo":
      return `❓ ${resposta.motivo}`;

    case "deletar": {
      const tipoTexto = resposta.tipo === "ambos" ? "itens" : resposta.tipo === "tarefa" ? "tarefas" : "eventos";
      return `🗑️ Deletar ${tipoTexto} contendo "${resposta.termo}"?`;
    }

    case "criar":
      if (resposta.itens.length === 1) {
        const item = resposta.itens[0];
        const tipoTexto = item.tipo === "tarefa" ? "tarefa" : "evento";
        const icone = item.tipo === "tarefa" ? "✅" : "📅";

        let msg = `${icone} Criar ${tipoTexto} "${item.titulo}"`;

        if (item.tipo === "tarefa") {
          if (item.inicioPrevisto) {
              const data = DateTime.fromISO(item.inicioPrevisto, { zone: "utc" })
              .setZone(tz)
              .setLocale("pt-BR")
              .toFormat("dd/MM/yyyy 'às' HH:mm");
            msg += ` em ${data}`;
            
            if (item.duracaoEstimadaEmMin) {
              const horas = Math.floor(item.duracaoEstimadaEmMin / 60);
              const min = item.duracaoEstimadaEmMin % 60;
              const strDuracao = horas > 0 
                ? `${horas}h${min > 0 ? min + 'm' : ''}`
                : `${min}m`;
              msg += ` (duração de ${strDuracao})`;
            }
          }
          if (item.prioridade && item.prioridade !== "NORMAL") {
            const prioridadeTexto = {
              BAIXA: "baixa prioridade",
              MEDIA: "média prioridade",
              ALTA: "alta prioridade"
            }[item.prioridade];
            msg += ` [${prioridadeTexto}]`;
          }
        } else { // evento
          if (item.dataInicio) {
            const dataInicio = DateTime.fromISO(item.dataInicio, { zone: "utc" })
              .setZone(tz)
              .setLocale("pt-BR")
              .toFormat("dd/MM/yyyy 'às' HH:mm");
            
            let dataStr = ` em ${dataInicio}`;

            if (item.dataFim) {
              const fim = DateTime.fromISO(item.dataFim, { zone: "utc" }).setZone(tz);
              // Se termina no mesmo dia, mostra só a hora
              const inicio = DateTime.fromISO(item.dataInicio, { zone: "utc" }).setZone(tz);
              if (fim.hasSame(inicio, 'day')) {
                dataStr += ` até às ${fim.toFormat("HH:mm")}`;
              } else {
                dataStr += ` até ${fim.setLocale("pt-BR").toFormat("dd/MM/yyyy 'às' HH:mm")}`;
              }
            }
            msg += dataStr;
          }
          if (item.local) {
            msg += ` em ${item.local}`;
          }
        }

        if (item.descricao) {
          msg += `\nDescrição: ${item.descricao}`;
        }

        if (item.subtarefas && item.subtarefas.length > 0) {
          msg += `\nSubtarefas: ${item.subtarefas.map(s => s.titulo).join(", ")}`;
        }

        return msg + "?";
      } else {
        // Múltiplos itens
        const tipos = resposta.itens.map(item => item.tipo);
        const tarefas = tipos.filter(t => t === "tarefa").length;
        const eventos = tipos.filter(t => t === "evento").length;

        let msg = "📝 Criar ";
        if (tarefas > 0 && eventos > 0) {
          msg += `${tarefas} tarefa${tarefas > 1 ? 's' : ''} e ${eventos} evento${eventos > 1 ? 's' : ''}`;
        } else if (tarefas > 0) {
          msg += `${tarefas} tarefa${tarefas > 1 ? 's' : ''}`;
        } else {
          msg += `${eventos} evento${eventos > 1 ? 's' : ''}`;
        }

        const titulos = resposta.itens.map(item => `"${item.titulo}"`).join(", ");
        msg += `: ${titulos}?`;

        return msg;
      }

    default:
      return "❓ Comando não reconhecido";
  }
}