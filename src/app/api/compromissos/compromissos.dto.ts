import { z } from "zod";

const DiaSemanaEnum = z.enum([
  "DOMINGO",
  "SEGUNDA",
  "TERCA",
  "QUARTA",
  "QUINTA",
  "SEXTA",
  "SABADO",
]);

const TipoCompromissoEnum = z.enum(["TAREFA", "EVENTO"]);

const HoraSchema = z
  .string()
  .regex(/^\d{2}:\d{2}$/, "Formato de hora inválido. Use HH:MM");

// Schema de um único bloco — um compromisso ocupa um dia/horário específico
export const BlocoCompromissoSchema = z.object({
  diaSemana: DiaSemanaEnum,
  horaInicio: HoraSchema,
  horaFim: HoraSchema,
});

// Schema de criação — título + descrição + array de blocos (mínimo 1)
export const CriarCompromissoSchema = z
  .object({
    titulo: z.string().min(1, "O título é obrigatório"),
    descricao: z.string().optional(),
    tipo: TipoCompromissoEnum.default("TAREFA"),
    blocos: z
      .array(BlocoCompromissoSchema)
      .min(1, "Selecione ao menos um bloco de horário"),
  })
  .refine(
    (data) =>
      data.blocos.every((b) => b.horaFim > b.horaInicio),
    { message: "horaFim deve ser posterior a horaInicio em todos os blocos" },
  );

// Schema de atualização de um compromisso individual (editado um por vez na grade)
export const AtualizarCompromissoSchema = z.object({
  titulo: z.string().min(1).optional(),
  descricao: z.string().optional(),
  tipo: TipoCompromissoEnum.optional(),
  diaSemana: DiaSemanaEnum.optional(),
  horaInicio: HoraSchema.optional(),
  horaFim: HoraSchema.optional(),
});

export type CriarCompromissoDTO = z.infer<typeof CriarCompromissoSchema>;
export type AtualizarCompromissoDTO = z.infer<typeof AtualizarCompromissoSchema>;
export type BlocoCompromisso = z.infer<typeof BlocoCompromissoSchema>;