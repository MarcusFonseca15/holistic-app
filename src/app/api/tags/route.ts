import { headers } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import { auth } from "@/lib/auth";

import { AtualizarTagSchema, CriarTagSchema } from "./tags.dto";
import { cadastrarTag, deletarTag, listarTags, atualizarTag } from "./tags.service";

/**
 * Listar todas as tags
 * @description Retorna todas as tags do usuário.
 * @response TagSchema[]
 * @tag Tags
 * @openapi
 */
export async function GET(req: NextRequest) {
  const sessao = await auth.api.getSession({ headers: await headers() });
  if (!sessao) {
    return NextResponse.json(
      { error: "Usuário não autorizado" },
      { status: 401 },
    );
  }

  const tags = await listarTags(sessao.user.id);
  return NextResponse.json(tags);
}

/**
 * Criar nova tag
 * @description Cria uma nova tag para o usuário.
 * @body CriarTagSchema
 * @response 201:TagSchema
 * @tag Tags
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

  const parsed = CriarTagSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.flatten() },
      { status: 400 },
    );
  }

  try {
    const novaTag = await cadastrarTag(parsed.data, sessao.user.id);
    return NextResponse.json(novaTag, { status: 201 });
  } catch (error) {
    const mensagem = error instanceof Error ? error.message : "Erro interno";
    return NextResponse.json({ error: mensagem }, { status: 422 });
  }
}
