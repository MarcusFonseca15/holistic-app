import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session || !session.user?.id) {
      return Response.json({ error: "Não autorizado" }, { status: 401 });
    }

    const { id } = params;

    // Buscar o ItemTag específico
    const itemTag = await prisma.itemTag.findUnique({
      where: { id },
      include: {
        tag: true,
        tarefa: {
          include: {
            subtarefas: {
              orderBy: { ordem: "asc" },
            },
          },
        },
        evento: true,
      },
    });

    if (!itemTag) {
      return Response.json(
        { error: "ItemTag não encontrado" },
        { status: 404 },
      );
    }

    // Verificar se o usuário tem permissão para acessar este item
    const tagUser = itemTag.tag.usuarioId;
    if (tagUser !== session.user.id) {
      return Response.json({ error: "Não autorizado" }, { status: 403 });
    }

    return Response.json(itemTag);
  } catch (error) {
    console.error("Erro ao buscar ItemTag:", error);
    return Response.json({ error: "Erro ao buscar ItemTag" }, { status: 500 });
  }
}
