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
}

export interface NovoCompromisso {
  diaSemana: DiaSemana;
  horaInicio: string;
  horaFim: string;
}

export interface ResultadoColisao {
  temColisao: boolean;
  comprometidos: CompromissoRotina[]; // compromissos que colidem
}

export interface ResultadoEmpurrao {
  sucesso: boolean;
  ajustes: Array<{ id: string; novaHoraInicio: string; novaHoraFim: string }>;
  semEspaco: boolean; // true se a cadeia ultrapassar 23:59
}

// ── Helpers de tempo ──────────────────────────────────────────────────────────

/*Converte "HH:MM" para minutos desde meia-noite */
export function toMinutos(hora: string): number {
  const [h, m] = hora.split(":").map(Number);
  return h * 60 + m;
}

/*Converte minutos desde meia-noite para "HH:MM" */
export function toHora(minutos: number): string {
  const h = Math.floor(minutos / 60) % 24;
  const m = minutos % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/*Duração em minutos de um compromisso */
export function duracao(
  c: Pick<CompromissoRotina, "horaInicio" | "horaFim">,
): number {
  return toMinutos(c.horaFim) - toMinutos(c.horaInicio);
}

// ── Colisão ───────────────────────────────────────────────────────────────────

export function detectarColisao(
  novo: NovoCompromisso,
  existentes: CompromissoRotina[],
): ResultadoColisao {
  const novoInicio = toMinutos(novo.horaInicio);
  const novoFim = toMinutos(novo.horaFim);

  const comprometidos = existentes.filter((c) => {
    if (c.diaSemana !== novo.diaSemana) return false;
    const cInicio = toMinutos(c.horaInicio);
    const cFim = toMinutos(c.horaFim);
    // colisão: novo começa antes do existente terminar E termina depois do existente começar
    return novoInicio < cFim && novoFim > cInicio;
  });

  return { temColisao: comprometidos.length > 0, comprometidos };
}

// ── Empurrão ──────────────────────────────────────────────────────────────────

/**
 * Calcula o deslocamento em cadeia dos compromissos posteriores ao novo.
 * 1. Pega todos os compromissos do mesmo dia ordenados por horaInicio
 * 2. Insere o novo na posição correta
 * 3. Para cada compromisso posterior que colide com o anterior, empurra pelo tempo necessário
 * 4. Se algum ultrapassar 23:59, marca semEspaco = true
 */
export function calcularEmpurrao(
  novo: NovoCompromisso,
  existentes: CompromissoRotina[],
): ResultadoEmpurrao {
  const doDia = existentes
    .filter((c) => c.diaSemana === novo.diaSemana)
    .sort((a, b) => toMinutos(a.horaInicio) - toMinutos(b.horaInicio));

  const ajustes: ResultadoEmpurrao["ajustes"] = [];
  let semEspaco = false;

  // Referência: fim do novo compromisso inserido
  let fimAnterior = toMinutos(novo.horaFim);

  for (const c of doDia) {
    const cInicio = toMinutos(c.horaInicio);
    const cFim = toMinutos(c.horaFim);

    // Se este compromisso começa depois do fim do anterior, não precisa empurrar
    if (cInicio >= fimAnterior) break;

    const duracaoC = cFim - cInicio;
    const novoInicio = fimAnterior;
    const novoFimC = novoInicio + duracaoC;

    if (novoFimC > 23 * 60 + 59) {
      semEspaco = true;
      break;
    }

    ajustes.push({
      id: c.id,
      novaHoraInicio: toHora(novoInicio),
      novaHoraFim: toHora(novoFimC),
    });

    fimAnterior = novoFimC;
  }

  return { sucesso: !semEspaco, ajustes, semEspaco };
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
