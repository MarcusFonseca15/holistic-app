/**
 * Factory de repositories.
 *
 * O service nunca instancia o repository diretamente.
 * Ele chama obterTarefaRepository() e recebe a implementação correta
 * baseada no ambiente (cloud ou local).
 *
 * Para mudar o comportamento de todo o sistema:
 * - Setar NEXT_PUBLIC_MODO_OFFLINE=true
 * - Ou chamar setModoOffline(true) programaticamente quando a conexão cair
 */
//SOMENTE importado em server-side
import { TarefaRepositoryCloud } from "../../repositories/cloud/TarefaRepositoryCloud";
import type { ITarefaRepository } from "../../repositories/interfaces/Tarefas/ItarefaRepository";
import { TarefaRepositoryLocal } from "../../repositories/local/TarefaRepositoryLocal";
import { estaOffline } from "./modo-offline";

let _modoOffline = process.env.NEXT_PUBLIC_MODO_OFFLINE === "true";

export function setModoOffline(offline: boolean) {
  _modoOffline = offline;
}

export function obterTarefaRepository(): ITarefaRepository {
  console.log("[factory] modo offline:", estaOffline());
  return estaOffline()
    ? new TarefaRepositoryLocal()
    : new TarefaRepositoryCloud();
}

// Futuramente, adicionar aqui:
// export function obterEventoRepository(): IEventoRepository { ... }
// export function obterSubtarefaRepository(): ISubtarefaRepository { ... }
