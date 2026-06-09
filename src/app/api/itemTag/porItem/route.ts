import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) {
    return Response.json({ error: "Não autorizado" }, { status: 401 });
  }

  const url = new URL(request.url);
  const tarefaId = url.searchParams.get("tarefaId");
  const eventoId = url.searchParams.get("eventoId");

  if (!tarefaId && !eventoId) {
    return Response.json(
      { error: "Informe tarefaId ou eventoId" },
      { status: 400 }
    );
  }

  const itens = await prisma.itemTag.findMany({
    where: {
      ...(tarefaId ? { tarefaId } : {}),
      ...(eventoId ? { eventoId } : {}),
      tag: { usuarioId: session.user.id },
    },
    include: { tag: true },
  });

  return Response.json(itens);
}