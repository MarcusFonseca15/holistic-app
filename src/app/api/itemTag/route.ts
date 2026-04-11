import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { BuscarPorTagsSchema } from "./itemTag.dto";
import { buscarItemsPorTagsNomeService } from "./itemTag.service";

// GET /api/itemTag?tags=trabalho,urgente&tipo=TAREFA
// Busca tarefas/eventos por nomes de tags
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
