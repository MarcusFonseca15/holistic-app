import { useCallback, useState, useEffect } from "react";
import { Tarefa, Evento, DayModalState } from "@/app/types/dayModal";
import { DateTime } from "luxon";

export function useDayModal(initialDate: string, isOpen: boolean = true) {
  const [date, setDate] = useState(initialDate);
  const [state, setState] = useState<DayModalState>({
    tarefas: [],
    eventos: [],
    loading: false,
    error: null,
  });

  
  // Fetch tarefas e eventos para uma data específica
  const fetchDayData = useCallback(async (dateIso: string) => {
    setState((prev) => ({ ...prev, loading: true, error: null }));

    try {
      console.log("📅 Fetching data for date:", dateIso);

      // Obter timezone do navegador
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      console.log("🌍 Timezone:", tz);

      // Fetch tarefas
      const tarefasUrl = `/api/tarefas?date=${dateIso}&tz=${encodeURIComponent(tz)}`;
      console.log("🔗 Tarefas URL:", tarefasUrl);

      const tarefasRes = await fetch(tarefasUrl, {
        method: "GET",
        credentials: "include",
        headers: { Accept: "application/json" },
      });

      console.log("📊 Tarefas response status:", tarefasRes.status);

      if (!tarefasRes.ok) {
        const errorText = await tarefasRes.text();
        console.error("❌ Erro ao buscar tarefas:", errorText);
        throw new Error(`Erro ao buscar tarefas: ${tarefasRes.status}`);
      }

      const tarefasJson = await tarefasRes.json();
      console.log("📦 Tarefas JSON:", tarefasJson);

      // A API retorna { data: [...], meta: {...} } quando usa date/tz
      const tarefasArray = tarefasJson.data || tarefasJson.tarefas || [];

      const tarefas: Tarefa[] = tarefasArray.map((t: any) => ({
        ...t,
        inicioPrevisto: t.inicioPrevisto ? new Date(t.inicioPrevisto) : null,
        fimPrevisto: t.fimPrevisto ? new Date(t.fimPrevisto) : null,
        criadaEm: new Date(t.criadaEm),
        concluidaEm: t.concluidaEm ? new Date(t.concluidaEm) : null,
      }));

      console.log("✅ Tarefas mapeadas:", tarefas);

      // Fetch eventos
      const eventosUrl = `/api/eventos?date=${dateIso}&tz=${encodeURIComponent(tz)}`;
      console.log("🔗 Eventos URL:", eventosUrl);

      const eventosRes = await fetch(eventosUrl, {
        method: "GET",
        credentials: "include",
        headers: { Accept: "application/json" },
      });

      console.log("📊 Eventos response status:", eventosRes.status);

      if (!eventosRes.ok) {
        const errorText = await eventosRes.text();
        console.error("❌ Erro ao buscar eventos:", errorText);
        throw new Error(`Erro ao buscar eventos: ${eventosRes.status}`);
      }

      const eventosJson = await eventosRes.json();
      console.log("📦 Eventos JSON:", eventosJson);

      // A API retorna { data: [...], meta: {...} } quando usa date/tz
      const eventosArray = eventosJson.data || eventosJson.eventos || [];

      const eventos: Evento[] = eventosArray.map((e: any) => ({
        ...e,
        dataInicio: new Date(e.dataInicio),
        dataFim: new Date(e.dataFim),
      }));

      console.log("✅ Eventos mapeados:", eventos);

      setState((prev) => ({
        ...prev,
        tarefas,
        eventos,
        loading: false,
      }));
    } catch (err) {
      const errorMsg = (err as Error).message;
      console.error("💥 Erro geral:", errorMsg);
      setState((prev) => ({
        ...prev,
        error: errorMsg,
        loading: false,
      }));
    }
  }, []);

   useEffect(() => {
    if (isOpen) {
      console.log("initialDate mudou para:", initialDate);
      setDate(initialDate);
      fetchDayData(initialDate);
    }
  }, [initialDate, fetchDayData, isOpen]); // ← Adicione isOpen aqui

  // Navegar para próxima/anterior data
  const goToDate = useCallback(
    (direction: "prev" | "next") => {
      const current = DateTime.fromISO(date);
      const next =
        direction === "next"
          ? current.plus({ days: 1 })
          : current.minus({ days: 1 });

      const newDate = next.toISODate();
      console.log(`📆 Navegando para ${direction}:`, newDate);
      setDate(newDate);
      fetchDayData(newDate);
    },
    [date, fetchDayData]
  );

  // Deletar tarefa
  const deleteTarefa = useCallback(async (id: string) => {
    try {
      console.log("🗑️ Deletando tarefa:", id);
      const res = await fetch(`/api/tarefas/${id}`, {
        method: "DELETE",
        credentials: "include",
        headers: { Accept: "application/json" },
      });

      if (!res.ok) {
        throw new Error(`Erro ao deletar tarefa: ${res.status}`);
      }

      console.log("✅ Tarefa deletada");

      setState((prev) => ({
        ...prev,
        tarefas: prev.tarefas.filter((t) => t.id !== id),
      }));

      window.dispatchEvent(new CustomEvent("agenda-refresh"));

      return true;
    } catch (err) {
      const errorMsg = (err as Error).message;
      console.error("❌ Erro ao deletar:", errorMsg);
      setState((prev) => ({
        ...prev,
        error: errorMsg,
      }));
      return false;
    }
  }, []);

  // Deletar evento
  const deleteEvento = useCallback(async (id: string) => {
    try {
      console.log("🗑️ Deletando evento:", id);
      const res = await fetch(`/api/eventos/${id}`, {
        method: "DELETE",
        credentials: "include",
        headers: { Accept: "application/json" },
      });

      if (!res.ok) {
        throw new Error(`Erro ao deletar evento: ${res.status}`);
      }

      console.log("✅ Evento deletado");

      setState((prev) => ({
        ...prev,
        eventos: prev.eventos.filter((e) => e.id !== id),
      }));

      window.dispatchEvent(new CustomEvent("agenda-refresh"));

      return true;
    } catch (err) {
      const errorMsg = (err as Error).message;
      console.error("❌ Erro ao deletar:", errorMsg);
      setState((prev) => ({
        ...prev,
        error: errorMsg,
      }));
      return false;
    }
  }, []);

  // Finalizar tarefa (marcar como CONCLUIDA)
 // Finalizar tarefa (marcar como CONCLUIDA)
const finalizeTarefa = useCallback(async (id: string) => {
  try {
    console.log("✔️ Finalizando tarefa:", id);
    const res = await fetch(`/api/tarefas/${id}/concluir`, {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
    });

    if (!res.ok) {
      throw new Error(`Erro ao finalizar tarefa: ${res.status}`);
    }

    console.log("✅ Tarefa finalizada");

    setState((prev) => ({
      ...prev,
      tarefas: prev.tarefas.map((t) =>
        t.id === id
          ? {
              ...t,
              estaConcluida: true,
              concluidaEm: new Date(),
            }
          : t
      ),
    }));

    window.dispatchEvent(new CustomEvent("agenda-refresh"));

    return true;
  } catch (err) {
    const errorMsg = (err as Error).message;
    console.error("❌ Erro ao finalizar:", errorMsg);
    setState((prev) => ({
      ...prev,
      error: errorMsg,
    }));
    return false;
  }
}, []);

  // Finalizar evento
  const finalizeEvento = useCallback(async (id: string) => {
    try {
      console.log("✔️ Finalizando evento:", id);
      const res = await fetch(`/api/eventos/${id}`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "CONCLUIDA" }),
      });

      if (!res.ok) {
        throw new Error(`Erro ao finalizar evento: ${res.status}`);
      }

      console.log("✅ Evento finalizado");

      setState((prev) => ({
        ...prev,
        eventos: prev.eventos.filter((e) => e.id !== id),
      }));

      window.dispatchEvent(new CustomEvent("agenda-refresh"));

      return true;
    } catch (err) {
      const errorMsg = (err as Error).message;
      console.error("❌ Erro ao finalizar:", errorMsg);
      setState((prev) => ({
        ...prev,
        error: errorMsg,
      }));
      return false;
    }
  }, []);

  const toggleSubtarefa = useCallback(
    async (tarefaId: string, subtarefaId: string, estaConcluida: boolean) => {
      try {
        console.log("🔄 Toggling subtarefa:", subtarefaId);

        const res = await fetch(`/api/subtarefas/${subtarefaId}`, {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ estaConcluida: !estaConcluida }),
        });

        if (!res.ok) {
          throw new Error(`Erro ao atualizar subtarefa: ${res.status}`);
        }

        console.log("✅ Subtarefa atualizada");

        // ✅ Refetch a tarefa inteira para pegar estaConcluida atualizado
        const tarefaRes = await fetch(
          `/api/tarefas/${tarefaId}`,
          {
            credentials: "include",
          }
        );

        if (!tarefaRes.ok) {
          throw new Error("Erro ao buscar tarefa atualizada");
        }

        const tarefaAtualizada = await tarefaRes.json();

        // Atualiza o estado com a tarefa completa do backend
        setState((prev) => ({
          ...prev,
          tarefas: prev.tarefas.map((t) =>
            t.id === tarefaId ? tarefaAtualizada : t
          ),
        }));

        return true;
      } catch (err) {
        const errorMsg = (err as Error).message;
        console.error("❌ Erro ao toggle subtarefa:", errorMsg);
        setState((prev) => ({
          ...prev,
          error: errorMsg,
        }));
        return false;
      }
    },
    []
  );

  return {
    date,
    ...state,
    fetchDayData,
    goToDate,
    deleteTarefa,
    deleteEvento,
    finalizeTarefa,
    finalizeEvento,
    toggleSubtarefa,
  };
}