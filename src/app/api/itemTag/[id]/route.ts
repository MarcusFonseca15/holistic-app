import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session || !session.user?.id) {
      return Response.json({ error: "Não autorizado" }, { status: 401 });
    }

    const { id } = await params;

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

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session || !session.user?.id) {
      return Response.json({ error: "Não autorizado" }, { status: 401 });
    }

    const { id } = await params;

    const itemTag = await prisma.itemTag.findUnique({
      where: { id },
      include: { tag: true },
    });

    if (!itemTag) {
      return Response.json({ error: "ItemTag não encontrado" }, { status: 404 });
    }

    if (itemTag.tag.usuarioId !== session.user.id) {
      return Response.json({ error: "Não autorizado" }, { status: 403 });
    }

    await prisma.itemTag.delete({ where: { id } });

    return Response.json({ success: true });
  } catch (error) {
    console.error("Erro ao remover ItemTag:", error);
    return Response.json({ error: "Erro ao remover ItemTag" }, { status: 500 });
  }
}
