import { headers } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { auth } from "@/lib/auth";

import { verificarColisao } from "../rotina.service";

const VerificarColisaoSchema = z.object({
  diaSemana: z.number().int().min(0).max(6),
  horaInicio: z.string().regex(/^\d{2}:\d{2}$/, "Formato HH:MM"),
  horaFim: z.string().regex(/^\d{2}:\d{2}$/, "Formato HH:MM"),
});

/**
 * Verificar colisão de horário
 * @description Verifica se um novo compromisso colide com os existentes na rotina.
 * Não persiste nada — apenas consulta e retorna o resultado.
 * @body VerificarColisaoSchema
 * @response ResultadoColisao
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
  const parsed = VerificarColisaoSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const resultado = await verificarColisao(sessao.user.id, parsed.data);
  return NextResponse.json(resultado);
}
