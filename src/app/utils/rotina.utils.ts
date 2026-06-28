/*lógica pura de detecção de colisão e cálculo de empurrão. Função pura, testável sem banco ou HTTP */
//lógica de colisão e empurrão

export type DiaSemana = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = dom, 1 = seg, 2 = ter ... 6 = sáb

export interface CompromissoRotina {
  id: string;
  titulo: string;
  diaSemana: DiaSemana;
  horaInicio: string; // "HH:MM"
  horaFim: string; // "HH:MM"
  tipo: "TAREFA" | "EVENTO";
  cor?: string | null;
}

// Converte "HH:MM" para minutos desde meia-noite
export function toMinutos(hora: string): number {
  const [h, m] = hora.split(":").map(Number);
  return h * 60 + m;
}

// Converte minutos desde meia-noite para "HH:MM"
export function toHora(minutos: number): string {
  const h = Math.floor(minutos / 60) % 24;
  const m = minutos % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

// Duração em minutos de um compromisso
export function duracao(
  c: Pick<CompromissoRotina, "horaInicio" | "horaFim">,
): number {
  return toMinutos(c.horaFim) - toMinutos(c.horaInicio);
}

// ── Organização da grade ──────────────────────────────────────────────────────

export function agruparPorDia(
  compromissos: CompromissoRotina[],
): Record<DiaSemana, CompromissoRotina[]> {
  const resultado = {
    0: [],
    1: [],
    2: [],
    3: [],
    4: [],
    5: [],
    6: [],
  } as Record<DiaSemana, CompromissoRotina[]>;
  for (const c of compromissos) {
    resultado[c.diaSemana].push(c);
  }
  return resultado;
}

export const NOMES_DIA: Record<DiaSemana, string> = {
  0: "Dom",
  1: "Seg",
  2: "Ter",
  3: "Qua",
  4: "Qui",
  5: "Sex",
  6: "Sáb",
};

/*Slots de 30 em 30 minutos das 06h às 22h */
export function gerarSlots(inicio = 6, fim = 22): string[] {
  const slots: string[] = [];
  for (let h = inicio; h < fim; h++) {
    slots.push(toHora(h * 60));
    slots.push(toHora(h * 60 + 30));
  }
  return slots;
}
