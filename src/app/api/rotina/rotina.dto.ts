import { z } from "zod";

// ── HORA ──────────────────────────────────────────────────────────────────────

/** Valida string no formato "HH:MM" */
const HoraSchema = z
  .string()
  .regex(/^\d{2}:\d{2}$/, 'Hora deve estar no formato "HH:MM"');

// ── ROTINA ────────────────────────────────────────────────────────────────────

export const RotinaSchema = z.object({
  id: z.string().cuid(),
  usuarioId: z.string().cuid(),
  nome: z.string().min(1),
  descricao: z.string().nullable(),
  ativa: z.boolean(),
  criadaEm: z.coerce.date(),
  atualizadoEm: z.coerce.date(),
});

export const CriarRotinaSchema = z.object({
  nome: z.string().min(1, "O nome da rotina é obrigatório"),
  descricao: z.string().optional(),
  ativa: z.boolean().default(false),
});

export const AtualizarRotinaSchema = CriarRotinaSchema.partial();

// ── COMPROMISSO ───────────────────────────────────────────────────────────────

export const CompromissoSchema = z.object({
  id: z.string().cuid(),
  rotinaId: z.string().cuid(),
  usuarioId: z.string().cuid(),
  titulo: z.string().min(1),
  descricao: z.string().nullable(),
  tipo: z.enum(["TAREFA", "EVENTO"]),
  diaSemana: z.enum([
    "SEGUNDA",
    "TERCA",
    "QUARTA",
    "QUINTA",
    "SEXTA",
    "SABADO",
    "DOMINGO",
  ]),
  horaInicio: HoraSchema,
  horaFim: HoraSchema,
  prioridade: z.enum(["NORMAL", "BAIXA", "MEDIA", "ALTA"]).nullable(),
  local: z.string().nullable(),
  criadoEm: z.coerce.date(),
  atualizadoEm: z.coerce.date(),
});

/** Schema de um único compromisso para criação */
const ItemCompromissoSchema = z
  .object({
    titulo: z.string().min(1, "O título é obrigatório"),
    descricao: z.string().optional(),
    tipo: z.enum(["TAREFA", "EVENTO"]),
    diaSemana: z.enum([
      "SEGUNDA",
      "TERCA",
      "QUARTA",
      "QUINTA",
      "SEXTA",
      "SABADO",
      "DOMINGO",
    ]),
    horaInicio: HoraSchema,
    horaFim: HoraSchema,
    prioridade: z.enum(["NORMAL", "BAIXA", "MEDIA", "ALTA"]).optional(),
    local: z.string().optional(),
  })
  .refine(
    (d) => d.horaFim > d.horaInicio,
    { message: "horaFim deve ser posterior a horaInicio", path: ["horaFim"] },
  );

/**
 * POST /api/rotinas/[rotinaId]/compromissos
 *
 * Aceita um array — permite criar N compromissos (seleção em grade)
 * ou apenas 1 num único round-trip.
 */
export const CriarCompromissosSchema = z.object({
  compromissos: z
    .array(ItemCompromissoSchema)
    .min(1, "Envie ao menos um compromisso"),
});

export const AtualizarCompromissoSchema = ItemCompromissoSchema.partial().refine(
  (d) => {
    if (d.horaInicio && d.horaFim) return d.horaFim > d.horaInicio;
    return true;
  },
  { message: "horaFim deve ser posterior a horaInicio", path: ["horaFim"] },
);

// ── TIPOS ─────────────────────────────────────────────────────────────────────

export type RotinaDTO = z.infer<typeof RotinaSchema>;
export type CriarRotinaDTO = z.infer<typeof CriarRotinaSchema>;
export type AtualizarRotinaDTO = z.infer<typeof AtualizarRotinaSchema>;
export type CompromissoDTO = z.infer<typeof CompromissoSchema>;
export type CriarCompromissosDTO = z.infer<typeof CriarCompromissosSchema>;
export type AtualizarCompromissoDTO = z.infer<typeof AtualizarCompromissoSchema>;