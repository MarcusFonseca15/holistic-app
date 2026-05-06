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
import { EventoRepositoryCloud } from "../../repositories/cloud/EventoRepositoryCloud";
import { TarefaRepositoryCloud } from "../../repositories/cloud/TarefaRepositoryCloud";
import type { IEventoRepository } from "../../repositories/interfaces/Eventos/IEventoRepository";
import type { ITarefaRepository } from "../../repositories/interfaces/Tarefas/ItarefaRepository";
import { EventoRepositoryLocal } from "../../repositories/local/EventoRepositoryLocal";
import { TarefaRepositoryLocal } from "../../repositories/local/TarefaRepositoryLocal";
import { estaOffline } from "./modo-offline";

export function obterTarefaRepository(offline?: boolean): ITarefaRepository {
  const modo = offline ?? estaOffline();
  console.log("[factory] modo offline (tarefas):", modo);
  return modo ? new TarefaRepositoryLocal() : new TarefaRepositoryCloud();
}

export function obterEventoRepository(offline?: boolean): IEventoRepository {
  const modo = offline ?? estaOffline();
  console.log("[factory] modo offline (eventos):", modo);
  return modo ? new EventoRepositoryLocal() : new EventoRepositoryCloud();
}
