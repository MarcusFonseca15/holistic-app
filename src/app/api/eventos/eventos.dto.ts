import { Frequencia } from "@prisma/client";
import { z } from "zod";

export const EventoSchema = z.object({
  id: z.string().cuid(),
  titulo: z.string().min(1),
  descricao: z.string().nullable(),
  dataInicio: z.coerce.date({
    message: "A data de início é obrigatória",
  }),
  dataFim: z.coerce.date().nullable(),
  duracaoEstimadaEmMin: z.number().nullable(),
  frequencia: z.nativeEnum(Frequencia).nullable(),
  eRotina: z.boolean(),
  local: z.string().nullable(),
  criadaEm: z.coerce.date(),
});

export const CriarEventoSchema = z.object({
  titulo: z.string().min(1, "O título é obrigatório"),
  descricao: z.string().optional(),
  dataInicio: z.coerce.date(),
  dataFim: z.coerce.date(),
  duracaoEstimadaEmMin: z.number().optional(),
  frequencia: z.nativeEnum(Frequencia).optional(),
  eRotina: z.boolean().default(false),
  local: z.string().optional(),
  tagIds: z.array(z.string().cuid()).optional(),
  cor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).nullable().optional(),
});

export const AtualizarEventoSchema = CriarEventoSchema.partial();

export const DeletarEventoSchema = z.object({
  id: z.string().cuid("ID do evento inválido"),
});

export type Evento = z.infer<typeof EventoSchema>;
export type CriarEventoDTO = z.infer<typeof CriarEventoSchema>;
export type AtualizarEventoDTO = z.infer<typeof AtualizarEventoSchema>;
export type DeletarEventoDTO = z.infer<typeof DeletarEventoSchema>;
