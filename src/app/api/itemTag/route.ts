import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { BuscarPorTagsSchema, CriarItemTagSchema } from "./itemTag.dto";
import { buscarItemsPorTagsNomeService, cadastrarItemTag } from "./itemTag.service";

/**
 * Buscar tarefas e eventos por tags
 * @description Busca tarefas e/ou eventos do usuário que possuem as tags especificadas.
 * @queryParam tags string - nomes das tags separadas por vírgula (obrigatório)
 * @queryParam tipo string - tipo de busca: TAREFA, EVENTO ou AMBOS (default: AMBOS)
 * @response 200 - Se tipo é TAREFA ou EVENTO: TarefaSchema[] ou EventoSchema[]
 * @response 200 - Se tipo é AMBOS: { tarefas: TarefaSchema[], eventos: EventoSchema[] }
 * @response 400 - Parâmetros inválidos
 * @response 401 - Usuário não autorizado
 * @response 500 - Erro interno
 * @tag ItemTag
 * @openapi
 */
export async function GET(request: Request) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session || !session.user?.id) {
      return Response.json({ error: "Não autorizado" }, { status: 401 });
    }

    const url = new URL(request.url);
    const tagsParam = url.searchParams.get("tags");
    const tipoParam = url.searchParams.get("tipo") || "AMBOS";

    if (!tagsParam) {
      return Response.json(
        { error: "Parâmetro 'tags' é obrigatório (nomes separados por vírgula)" },
        { status: 400 }
      );
    }

    const nomeTags = tagsParam.split(",").map((tag) => tag.trim());

    const validacao = BuscarPorTagsSchema.safeParse({
      tags: nomeTags,
      tipo: tipoParam,
    });

    if (!validacao.success) {
      return Response.json(
        { error: "Parâmetros inválidos", detalhes: validacao.error },
        { status: 400 }
      );
    }

    const resultado = await buscarItemsPorTagsNomeService(
      session.user.id,
      validacao.data
    );

    return Response.json(resultado);
  } catch (error) {
    console.error("Erro ao buscar items por tags:", error);
    return Response.json(
      { error: "Erro ao buscar items por tags" },
      { status: 500 }
    );
  }
}

/**
 * Criar nova associação de tag
 * @description Cria uma nova associação entre uma tag e uma tarefa ou evento.
 * @body CriarItemTagSchema
 * @response 201:ItemTagSchema
 * @response 400 - Dados inválidos
 * @response 401 - Usuário não autorizado
 * @response 422 - Erro ao criar ItemTag (tag/tarefa/evento não existe ou já associado)
 * @tag ItemTag
 * @openapi
 */
export async function POST(req: NextRequest) {
  const sessao = await auth.api.getSession({ headers: await headers() });
  if (!sessao) {
    return NextResponse.json(
      { error: "Usuário não autorizado" },
      { status: 401 },
    );
  }

  const body = await req.json();

  const parsed = CriarItemTagSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.flatten() },
      { status: 400 },
    );
  }

  try {
    const novoItemTag = await cadastrarItemTag(parsed.data, sessao.user.id);
    return NextResponse.json(novoItemTag, { status: 201 });
  } catch (error) {
    const mensagem = error instanceof Error ? error.message : "Erro interno";
    return NextResponse.json({ error: mensagem }, { status: 422 });
  }
}
