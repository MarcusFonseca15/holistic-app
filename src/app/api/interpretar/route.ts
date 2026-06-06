import { headers } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import Groq from "groq-sdk";
import { DateTime } from "luxon";
import { z } from "zod";

import { auth } from "@/lib/auth";
import { deletarTarefa, listarTarefas, listarTarefasPorData } from "@/app/api/tarefas/tarefas.service";
import { deletarEvento, listarEventos, listarEventosPorData } from "@/app/api/eventos/eventos.service";

if (!process.env.GROQ_API_KEY) {
  console.warn("[interpretar] GROQ_API_KEY não configurada");
}

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// ── Schema de saída da IA (validado antes de chegar ao frontend) ──────────────

const RespostaIASchema = z.discriminatedUnion("acao", [
   z.object({
    acao: z.literal("nao_suportada"),
    motivo: z.string(),
  }),
  z.object({
    acao: z.literal("ambiguo"),
    motivo: z.string(),
  }),
  z.object({
    acao: z.literal("criar"),
    itens: z
      .array(
        z.object({
          tipo: z.enum(["tarefa", "evento"]),
          confianca: z.enum(["alta", "media", "baixa"]),
          camposNaoReconhecidos: z.array(z.string()).default([]),
          titulo: z.string().min(1),
          descricao: z.string().nullable().optional(),
          // Tarefas
          inicioPrevisto: z.string().nullable().optional(),
          fimPrevisto: z.string().nullable().optional(),
          duracaoEstimadaEmMin: z.number().nullable().optional(), // ← era z.number().optional()
          prioridade: z.enum(["NORMAL", "BAIXA", "MEDIA", "ALTA"]).nullable().optional(),
          ajusteAutomatico: z.boolean().nullable().optional(),
          eRotina: z.boolean().nullable().optional(),
          frequencia: z.enum(["NENHUMA", "SEMANAL", "MENSAL", "ANUAL"]).nullable().optional(),
          subtarefas: z.array(z.object({ titulo: z.string() })).max(3).nullable().optional(),
          // Eventos
          dataInicio: z.string().nullable().optional(),
          dataFim: z.string().nullable().optional(),
          local: z.string().nullable().optional(),
        }),
      )
      .min(1)
      .max(5),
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

function normalizarResposta(resposta: RespostaIA, _agora: DateTime, tz: string): RespostaIA {
  if (resposta.acao !== "criar") {
    return resposta;
  }

  const itensNormalizados = resposta.itens.map((item) => {
    const itemAjustado = { ...item };

    // Função interna para converter a string do relógio de parede do usuário para UTC real
    const converterParaUtc = (dataLocalStr: string | null | undefined): string | null => {
      if (!dataLocalStr) return null;
      // Trata se a IA porventura violar a regra e mandar com Z
      const limpa = dataLocalStr.endsWith("Z") ? dataLocalStr.slice(0, -1) : dataLocalStr;
      
      // Instancia dizendo que os números originais pertencem ao fuso do cliente
      const dtLocal = DateTime.fromISO(limpa, { zone: tz });
      // Exporta em UTC absoluto para persistência estável no banco de dados
      return dtLocal.isValid ? dtLocal.toUTC().toISO() : null;
    };

    if (item.tipo === "tarefa") {
      // Primeiramente converte a entrada base
      if (itemAjustado.inicioPrevisto) {
        itemAjustado.inicioPrevisto = converterParaUtc(itemAjustado.inicioPrevisto);
      }

      // REGRA 1: Se tem inicioPrevisto e duração, calcular fimPrevisto
      if (itemAjustado.inicioPrevisto && itemAjustado.duracaoEstimadaEmMin && !itemAjustado.fimPrevisto) {
        const inicio = DateTime.fromISO(itemAjustado.inicioPrevisto).toUTC();
        itemAjustado.fimPrevisto = inicio.plus({ minutes: itemAjustado.duracaoEstimadaEmMin }).toISO();
      }

      // REGRA 2: Se tem inicioPrevisto mas SEM duração e SEM fimPrevisto, aplica padrão de 1 hora
      if (itemAjustado.inicioPrevisto && !itemAjustado.duracaoEstimadaEmMin && !itemAjustado.fimPrevisto) {
        const inicio = DateTime.fromISO(itemAjustado.inicioPrevisto).toUTC();
        itemAjustado.fimPrevisto = inicio.plus({ hours: 1 }).toISO();
        itemAjustado.duracaoEstimadaEmMin = 60;
      }
      
      if (itemAjustado.fimPrevisto && !itemAjustado.fimPrevisto.endsWith("Z")) {
        itemAjustado.fimPrevisto = converterParaUtc(itemAjustado.fimPrevisto);
      }

    } else if (item.tipo === "evento") {
      // Converte as entradas do evento usando o fuso correto antes de tirar a diferença
      const originalInicio = itemAjustado.dataInicio;
      if (itemAjustado.dataInicio) {
        itemAjustado.dataInicio = converterParaUtc(itemAjustado.dataInicio);
      }

      // REGRA: Se tem dataInicio mas SEM dataFim, somar 1 hora baseado na linha temporal local
      if (originalInicio && !itemAjustado.dataFim) {
        const inicio = DateTime.fromISO(originalInicio, { zone: tz });
        itemAjustado.dataFim = inicio.plus({ hours: 1 }).toUTC().toISO();
      } else if (itemAjustado.dataFim) {
        itemAjustado.dataFim = converterParaUtc(itemAjustado.dataFim);
      }

      // REGRA: Se tem duração e omitiu dataFim secundária
      if (itemAjustado.dataInicio && itemAjustado.duracaoEstimadaEmMin && !itemAjustado.dataFim) {
        const inicio = DateTime.fromISO(itemAjustado.dataInicio).toUTC();
        itemAjustado.dataFim = inicio.plus({ minutes: itemAjustado.duracaoEstimadaEmMin }).toISO();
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

  return `Você é um parser especializado de comandos de agenda pessoal em português. Seu trabalho é extrair informações ditadas e retornar estritamente um JSON válido no formato especificado.

CONTEXTO TEMPORAL (CRÍTICO)
Hoje é: ${diaSemana}, ${dataFormatada} às ${horaFormatada} (Fuso do usuário: ${tz})
Amanhã é: ${agora.plus({ days: 1 }).toFormat("dd/MM/yyyy")}

REGRAS DE CONVERSÃO:
1. FORMATO DE DATA/HORA: Monte as propriedades de data e hora ("inicioPrevisto", "fimPrevisto", "dataInicio", "dataFim") SEMPRE como uma string no formato ISO 8601 LOCAL aproximado (YYYY-MM-DDTHH:mm:ss). NÃO mude o fuso e NÃO adicione o sufixo "Z" ou offsets (como -03:00). Escreva o horário exatamente como seria lido no relógio do usuário.
2. EVENTO vs TAREFA: 
   - Evento (compromisso fixo: reunião, consulta, aula): Requer "dataInicio" e "dataFim". Se a hora de fim for omitida, defina "dataFim" como 1 hora após "dataInicio".
   - Tarefa (ação flexível: estudar, comprar, academia): Requer "inicioPrevisto" (pode ser null) e "fimPrevisto" (null se não houver duração).
3. HORÁRIOS VAGOS: Se omitido o minuto/hora exata, use: "de manhã" = 09:00:00, "de tarde" = 14:00:00, "de noite" = 20:00:00.
4. DIA DA SEMANA: Se o usuário disser um dia (ex: "quinta") e hoje já for esse dia ou passou, use a quinta-feira da próxima semana.
5. EDIÇÃO: Comandos de alterar/mudar devem retornar "acao": "nao_suportada".

DELEÇÃO:
- Datas, horários e dias da semana são contexto temporal, não fazem parte do termo
- "termo" deve conter SOMENTE o nome/assunto do item
- "apaga minha reunião de terça-feira" → termo: "reunião", tipo: "evento"

EXEMPLOS DE ENTRADA E SAÍDA:

Input: "Cria um evento amanhã chamado Reunião às 8h da manhã"
Output: {
  "acao": "criar",
  "itens": [{
    "tipo": "evento",
    "confianca": "alta",
    "titulo": "Reunião",
    "dataInicio": "2026-06-02T08:00:00",
    "dataFim": "2026-06-02T09:00:00"
  }]
}

Input: "Preciso estudar para a prova amanhã de tarde"
Output: {
  "acao": "criar",
  "itens": [{
    "tipo": "tarefa",
    "confianca": "media",
    "titulo": "Estudar para a prova",
    "inicioPrevisto": "2026-06-02T14:00:00",
    "fimPrevisto": null
  }]
}

Input: "Apaga o compromisso da academia"
Output: {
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

    if (dadosInterpretados.acao === "deletar" && !dadosInterpretados.termo.trim()) {
      return NextResponse.json({
        acao: "nao_suportada",
        motivo: "Deleção em massa não é suportada por voz. Especifique o que deseja deletar.",
        mensagemConfirmacao: "❌ Deleção em massa não é permitida por voz. Seja mais específico.",
      });
    }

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



const DeleteInterpretacaoSchema = z.object({
  termo: z.string().min(1, "Campo 'termo' obrigatório"),
  tipo: z.enum(["tarefa", "evento", "ambos"]),
  datas: z.array(z.string()).optional(), // array de YYYY-MM-DD (opcional)
  tz: z.string().optional(),
});

function filtrarPorHoje(data?: string | Date | null, hojeUtc?: Date) {
  if (!data || !hojeUtc) return false;
  const fecha = typeof data === "string" ? new Date(data) : data;
  return fecha >= hojeUtc;
}

export async function DELETE(req: NextRequest) {
  const sessao = await auth.api.getSession({ headers: await headers() });
  if (!sessao) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const body = await req.json();
  const parseResult = DeleteInterpretacaoSchema.safeParse(body);
  if (!parseResult.success) {
    return NextResponse.json(
      { error: parseResult.error.flatten() },
      { status: 400 },
    );
  }

  const { termo, tipo } = parseResult.data;
  const hojeUtc = DateTime.now().startOf("day").toUTC().toJSDate();

  const datas: string[] | undefined = parseResult.data.datas;
  const tz = parseResult.data.tz ?? "America/Sao_Paulo";

  let tarefasIds: string[] = [];
  let eventosIds: string[] = [];

  if (datas && datas.length > 0) {
    // Buscar por cada data específica usando os endpoints por data
    for (const dateStr of datas) {
      try {
        const { tarefas } = await listarTarefasPorData(sessao.user.id, dateStr, tz, termo, 1, 100);
        tarefasIds.push(...tarefas.map((t) => t.id));
      } catch (err) {
        console.warn("[interpretar][DELETE] erro ao listar tarefas por data", err);
      }

      try {
        const { eventos } = await listarEventosPorData(sessao.user.id, dateStr, tz, termo, 1, 100);
        eventosIds.push(...eventos.map((e) => e.id));
      } catch (err) {
        console.warn("[interpretar][DELETE] erro ao listar eventos por data", err);
      }
    }

    // limitar a 5 itens cada
    tarefasIds = Array.from(new Set(tarefasIds)).slice(0, 5);
    eventosIds = Array.from(new Set(eventosIds)).slice(0, 5);
  } else {
    // Fallback anterior: buscar por termo global e filtrar por hoje
    const tarefas =
      tipo === "evento"
        ? []
        : await listarTarefas(sessao.user.id, termo);

    const eventos =
      tipo === "tarefa"
        ? []
        : await listarEventos(sessao.user.id, termo);

    const tarefasParaDeletar = tarefas
      .filter((tarefa) =>
        tarefa.inicioPrevisto || tarefa.fimPrevisto
          ? filtrarPorHoje(tarefa.inicioPrevisto ?? tarefa.fimPrevisto, hojeUtc)
          : true,
      )
      .slice(0, 5);

    const eventosParaDeletar = eventos
      .filter((evento) =>
        evento.dataInicio || evento.dataFim
          ? filtrarPorHoje(evento.dataInicio ?? evento.dataFim, hojeUtc)
          : true,
      )
      .slice(0, 5);

    tarefasIds = tarefasParaDeletar.map((tarefa) => tarefa.id);
    eventosIds = eventosParaDeletar.map((evento) => evento.id);
  }

  if (tarefasIds.length === 0 && eventosIds.length === 0) {
    return NextResponse.json(
      { error: "Nenhuma tarefa ou evento encontrado para exclusão." },
      { status: 404 },
    );
  }

  try {
    await Promise.all([
      ...tarefasIds.map((id) => deletarTarefa(id, sessao.user.id)),
      ...eventosIds.map((id) => deletarEvento(id, sessao.user.id)),
    ]);

    return NextResponse.json({
      mensagem: "Itens excluídos com sucesso.",
      deletados: {
        tarefas: tarefasIds,
        eventos: eventosIds,
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[interpretar][DELETE] Erro:", msg);
    return NextResponse.json(
      { error: `Erro ao excluir itens: ${msg}` },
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