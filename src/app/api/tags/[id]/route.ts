import { headers } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import { auth } from "@/lib/auth";

import { AtualizarTagSchema } from "../tags.dto";
import { atualizarTag, deletarTag } from "../tags.service";

/**
 * Deletar uma tag por ID
 * @description Deleta uma tag específica do usuário.
 * @response 204
 * @tag Tags
 * @openapi
 */
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const sessao = await auth.api.getSession({ headers: await headers() });
  if (!sessao) {
    return NextResponse.json(
      { error: "Usuário não autorizado" },
      { status: 401 },
    );
  }

  const { id } = await params;

  try {
    await deletarTag(id, sessao.user.id);
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    const mensagem = error instanceof Error ? error.message : "Erro interno";
    return NextResponse.json({ error: mensagem }, { status: 422 });
  }
}

/**
 * Buscar tag por ID
 * @description Retorna uma tag específica.
 * @response TagSchema
 * @tag Tags
 * @openapi
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const sessao = await auth.api.getSession({ headers: await headers() });
  if (!sessao) {
    return NextResponse.json(
      { error: "Usuário não autorizado" },
      { status: 401 },
    );
  }

  const { id } = await params;
  const { buscarTagPorId } = await import("../tags.repository");
  const tag = await buscarTagPorId(id, sessao.user.id);

  if (!tag) {
    return NextResponse.json(
      { error: "Tag não encontrada" },
      { status: 404 },
    );
  }

  return NextResponse.json(tag);
}

/**
 * Atualizar uma tag por ID
 * @description Atualiza parcialmente uma tag do usuário.
 * @body AtualizarTagSchema
 * @response TagSchema
 * @tag Tags
 * @openapi
 */
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const sessao = await auth.api.getSession({ headers: await headers() });
  if (!sessao) {
    return NextResponse.json(
      { error: "Usuário não autorizado" },
      { status: 401 },
    );
  }

  const { id } = await params;
  const body = await req.json();

  const parsed = AtualizarTagSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.flatten() },
      { status: 400 },
    );
  }

  try {
    const tagAtualizada = await atualizarTag(id, sessao.user.id, parsed.data);
    return NextResponse.json(tagAtualizada);
  } catch (error) {
    const mensagem = error instanceof Error ? error.message : "Erro interno";
    return NextResponse.json({ error: mensagem }, { status: 422 });
  }
}