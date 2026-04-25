import { headers } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { auth } from "@/lib/auth";

import { aplicarEmpurrao } from "../rotina.service";

const EmpurrarSchema = z.object({
  diaSemana: z.number().int().min(0).max(6),
  horaInicio: z.string().regex(/^\d{2}:\d{2}$/),
  horaFim: z.string().regex(/^\d{2}:\d{2}$/),
  // id do compromisso a substituir (opcional — usado na opção Substituir)
  substituirId: z.string().cuid().optional(),
});

/**
 * Aplicar empurrão em cadeia
 * @description Insere um novo compromisso e empurra os posteriores do mesmo dia.
 * Se não houver espaço, retorna erro 422 com semEspaco: true.
 * @body EmpurrarSchema
 * @response ResultadoEmpurrao
 * @tag Rotina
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
  const parsed = EmpurrarSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.flatten() },
      { status: 400 },
    );
  }

  try {
    const resultado = await aplicarEmpurrao(sessao.user.id, parsed.data);
    if (!resultado.sucesso) {
      return NextResponse.json(
        {
          error: "Sem espaço para empurrar os compromissos posteriores.",
          semEspaco: true,
        },
        { status: 422 },
      );
    }
    return NextResponse.json(resultado);
  } catch (error) {
    const mensagem = error instanceof Error ? error.message : "Erro interno";
    return NextResponse.json({ error: mensagem }, { status: 422 });
  }
}
