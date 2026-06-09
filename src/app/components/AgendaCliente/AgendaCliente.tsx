"use client";

import React, { useEffect, useState, useMemo } from "react";
import { DateTime } from "luxon";
import styles from "./AgendaCliente.module.scss";
import TaskForm from "../TaskForm/TaskForm";
import EventForm from "../EventForm/EventForm";

type Subtarefa = {
  id: string;
  titulo: string;
  estaConcluida: boolean;
};

type Tarefa = {
  id: string;
  titulo: string;
  descricao?: string | null;
  prioridade?: "NORMAL" | "BAIXA" | "MEDIA" | "ALTA" | null;
  status: "PENDENTE" | "EM_ANDAMENTO" | "CONCLUIDA";
  estaConcluida: boolean;
  criadaEm: string;
  inicioPrevisto?: string | null;
  fimPrevisto?: string | null;
  concluidaEm?: string | null;
  subtarefas?: Subtarefa[];
};

type Evento = {
  id: string;
  titulo: string;
  descricao?: string | null;
  dataInicio: string;
  dataFim?: string | null;
  local?: string | null;
  eRotina?: boolean;
  frequencia?: string | null;
};

type SelectedItem = 
  | { type: "tarefa"; data: Tarefa }
  | { type: "subtarefa"; data: Subtarefa; tarefaId: string }
  | { type: "evento"; data: Evento };

export default function AgendaClient() {
  const [tz] = useState(() => {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  });

  const [date, setDate] = useState<string>(() =>
    DateTime.now().setZone(tz).toISODate() ?? DateTime.now().toISODate()!
  );

  const [tarefas, setTarefas] = useState<Tarefa[]>([]);
  const [eventos, setEventos] = useState<Evento[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [page, setPage] = useState<number>(1);
  const pageSize = 3; // local pagination size
  const [total, setTotal] = useState<number | null>(null);
  const [q, setQ] = useState<string>("");
  const [searchType, setSearchType] = useState<"termo" | "tag">("termo");
  const [tagInput, setTagInput] = useState<string>("");

  // Seleção múltipla
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const [editingItem, setEditingItem] = useState<SelectedItem | null>(null);
  const [showEditForm, setShowEditForm] = useState(false);
  const [expandedTasks, setExpandedTasks] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetchForDate(date, 1, q);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const handleRefresh = () => {
      const searchQuery = searchType === "tag" ? tagInput : q;
      fetchForDate(date, 1, searchQuery, searchType);
    };
    window.addEventListener("agenda-refresh", handleRefresh);
    return () => window.removeEventListener("agenda-refresh", handleRefresh);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date, q, tagInput, searchType]);

  // 
  useEffect(() => {
  setExpandedTasks((prev) => {
    const next = new Set(prev);

    tarefas.forEach((t) => {
      if (!next.has(t.id)) {
        next.add(t.id);
      }
    });

    return next;
  });
}, [tarefas]);

  // Filtrar tarefas pelo dia selecionado (mesma lógica do backend)
  function filterTarefasByDate(tarefas: Tarefa[], targetDate: string, timezone: string): Tarefa[] {
    const start = DateTime.fromISO(targetDate, { zone: timezone }).startOf("day").toUTC();
    const end = DateTime.fromISO(targetDate, { zone: timezone }).endOf("day").toUTC();

    const startUtc = start.toJSDate();
    const endUtc = end.toJSDate();

    return tarefas.filter((t) => {
      // 1) Se concluidaEm está preenchida, verifica se está no dia
      if (t.concluidaEm) {
        const concluidaDate = new Date(t.concluidaEm);
        return concluidaDate >= startUtc && concluidaDate <= endUtc;
      }

      // 2a) Se tem inicioPrevisto e fimPrevisto, verifica se intersecta o dia
      if (t.inicioPrevisto && t.fimPrevisto) {
        const inicioDate = new Date(t.inicioPrevisto);
        const fimDate = new Date(t.fimPrevisto);
        return inicioDate <= endUtc && fimDate >= startUtc;
      }

      // 2b) Se tem só inicioPrevisto, verifica se está no dia
      if (t.inicioPrevisto && !t.fimPrevisto) {
        const inicioDate = new Date(t.inicioPrevisto);
        return inicioDate >= startUtc && inicioDate <= endUtc;
      }

      // 2c) Se não tem inicioPrevisto, usa criadaEm
      if (!t.inicioPrevisto) {
        const criadaDate = new Date(t.criadaEm);
        return criadaDate >= startUtc && criadaDate <= endUtc;
      }

      return false;
    });
  }

  // Filtrar eventos pelo dia selecionado (mesma lógica do backend)
  // Eventos que intersectam o intervalo [início do dia, fim do dia]
  function filterEventosByDate(eventos: Evento[], targetDate: string, timezone: string): Evento[] {
    const start = DateTime.fromISO(targetDate, { zone: timezone }).startOf("day").toUTC();
    const end = DateTime.fromISO(targetDate, { zone: timezone }).endOf("day").toUTC();

    const startUtc = start.toJSDate();
    const endUtc = end.toJSDate();

    return eventos.filter((e) => {
      const inicioDate = new Date(e.dataInicio);
      const fimDate = e.dataFim ? new Date(e.dataFim) : new Date(e.dataInicio);

      // Intersecção: dataInicio <= endUtc AND dataFim >= startUtc
      return inicioDate <= endUtc && fimDate >= startUtc;
    });
  }

  async function fetchForDate(targetDate: string, _pageParam = 1, searchQuery = "", type = "termo") {
    setLoading(true);
    try {
      let tarefasData: Tarefa[] = [];

      if (type === "tag" && searchQuery.trim()) {
        // Busca por tag
        const tagNames = searchQuery
          .split(",")
          .map((tag) => tag.trim())
          .filter((tag) => tag.length > 0);

        if (tagNames.length === 0) {
          setTarefas([]);
          setTotal(0);
          setPage(1);
          setLoading(false);
          return;
        }

        const params = new URLSearchParams();
        params.set("tags", tagNames.join(","));
        params.set("tipo", "TAREFA");

        try {
          const res = await fetch(`/api/itemTag?${params.toString()}`, {
            method: "GET",
          });
          const json = await res.json();
          if (res.ok) {
            // Filtrar tarefas pelo dia selecionado (mesma lógica de listarTarefasPorData)
            const allTarefas = Array.isArray(json) ? json : [];
            tarefasData = filterTarefasByDate(allTarefas, targetDate, tz);
          } else {
            console.error("Erro na busca por tag", json);
            tarefasData = [];
          }
        } catch (err) {
          console.error("Erro ao chamar /api/itemTag:", err);
          tarefasData = [];
        }
      } else if (type === "termo" || !searchQuery.trim()) {
        // Busca por termo (comportamento original)
        const params = new URLSearchParams();
        params.set("date", targetDate);
        params.set("tz", tz);
        params.set("limit", String(1000));
        if (searchQuery.trim()) {
          params.set("q", searchQuery);
        }

        const res = await fetch(`/api/tarefas?${params.toString()}`, {
          method: "GET",
        });
        const json = await res.json();
        if (res.ok) {
          tarefasData = json.data ?? (Array.isArray(json) ? json : []);
        } else {
          console.error("Erro na API", json);
          tarefasData = [];
        }
      }

      setTarefas(tarefasData);
      setTotal(tarefasData.length);
      setPage(1);

      // Carregar eventos
      try {
        const evParams = new URLSearchParams();
        evParams.set("date", targetDate);
        evParams.set("tz", tz);
        evParams.set("limit", String(1000));
        if (searchQuery.trim()) {
          evParams.set("q", searchQuery);
        }

        const evRes = await fetch(`/api/eventos?${evParams.toString()}`);
        if (evRes.ok) {
          const evData = await evRes.json();
          // Se vier no novo formato { data: [], meta: {} }, extrai o data
          // Se vier no formato antigo [], usa direto
          const eventosArray = evData.data ?? (Array.isArray(evData) ? evData : []);
          setEventos(Array.isArray(eventosArray) ? eventosArray : []);
        }
      } catch (err) {
        console.error("Erro ao carregar eventos:", err);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  // Selecionar/desselecionar item
  function toggleItemSelection(itemId: string, event: React.SyntheticEvent) {
    event.stopPropagation();
    setSelectedItems((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(itemId)) {
        newSet.delete(itemId);
      } else {
        newSet.add(itemId);
      }
      return newSet;
    });
  }

  // Ocultar/mostrar subtarefas
  function toggleSubtarefas(tarefaId: string) {
  setExpandedTasks((prev) => {
    const next = new Set(prev);

    if (next.has(tarefaId)) {
      next.delete(tarefaId);
    } else {
      next.add(tarefaId);
    }

    return next;
  });
}

  // Abrir formulário de edição
  function openEditForm(item: SelectedItem) {
    setEditingItem(item);
    setShowEditForm(true);
  }

  // Fechar formulário de edição
  function closeEditForm() {
    setShowEditForm(false);
    setEditingItem(null);
  }

  // Excluir items selecionados
  async function handleDeleteSelected() {
    if (selectedItems.size === 0) return;

    if (!confirm(`Excluir ${selectedItems.size} item(ns)?`)) return;

    try {
      for (const itemId of selectedItems) {
        // Determinar tipo (tarefa/subtarefa/evento)
        const tarefa = tarefas.find((t) => t.id === itemId);
        if (tarefa) {
          await fetch(`/api/tarefas/${itemId}`, { method: "DELETE" });
          setTarefas((prev) => prev.filter((t) => t.id !== itemId));
        } else {
          const evento = eventos.find((e) => e.id === itemId);
          if (evento) {
            await fetch(`/api/eventos/${itemId}`, { method: "DELETE" });
            setEventos((prev) => prev.filter((e) => e.id !== itemId));
          } else {
            // Pode ser subtarefa - buscar em todas as tarefas
            for (const t of tarefas) {
              const sub = t.subtarefas?.find((s) => s.id === itemId);
              if (sub) {
                await fetch(`/api/subtarefas/${itemId}`, { method: "DELETE" });
                setTarefas((prev) =>
                  prev.map((tar) => ({
                    ...tar,
                    subtarefas: (tar.subtarefas ?? []).filter((s) => s.id !== itemId),
                  }))
                );
                break;
              }
            }
          }
        }
      }

      setSelectedItems(new Set());
    } catch (err) {
      console.error("Erro ao excluir:", err);
      alert("Erro ao excluir item");
    }
  }

  // Handler para atualização de tarefa via formulário
  async function handleUpdateTarefa(updatedData: any) {
    if (!editingItem || editingItem.type !== "tarefa") return;

    try {
      const res = await fetch(`/api/tarefas/${editingItem.data.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedData),
      });

      if (res.ok) {
        const updated = await res.json();
        setTarefas((prev) =>
          prev.map((t) => (t.id === updated.id ? updated : t))
        );
        closeEditForm();
      }
    } catch (err) {
      console.error("Erro ao atualizar tarefa:", err);
    }
  }

  // Handler para atualização de evento via formulário
  async function handleUpdateEvento(updatedData: any) {
    if (!editingItem || editingItem.type !== "evento") return;

    try {
      const res = await fetch(`/api/eventos/${editingItem.data.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedData),
      });

      if (res.ok) {
        const updated = await res.json();
        setEventos((prev) =>
          prev.map((e) => (e.id === updated.id ? updated : e))
        );
        closeEditForm();
      }
    } catch (err) {
      console.error("Erro ao atualizar evento:", err);
    }
  }

  function changeDateBy(days: number) {
    const dt = DateTime.fromISO(date, { zone: tz }).plus({ days });
    const next = dt.toISODate() ?? date;
    setDate(next);
    const searchQuery = searchType === "tag" ? tagInput : q;
    fetchForDate(next, 1, searchQuery, searchType);
  }

  function goToPage(newPage: number) {
    if (newPage < 1) return;
    const totalPages = Math.max(1, Math.ceil((total ?? 0) / pageSize));
    if (newPage > totalPages) return;
    setPage(newPage);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function calcProgress(t: Tarefa) {
    const subt = t.subtarefas ?? [];
    if (subt.length > 0) {
      const done = subt.filter((s) => s.estaConcluida).length;
      return Math.round((done / subt.length) * 100);
    }
    return t.estaConcluida ? 100 : 0;
  }

  // Toggle subtarefa entre concluída/pendente
  async function handleToggleSubtarefa(tarefaId: string, subtarefaId: string, estaConcluida: boolean) {
    try {
      const res = await fetch(`/api/subtarefas/${subtarefaId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ estaConcluida: !estaConcluida }),
      });

      if (res.ok) {
        // Atualiza localmente
        setTarefas((prev) =>
          prev.map((t) => {
            if (t.id !== tarefaId) return t;
            return {
              ...t,
              subtarefas: (t.subtarefas ?? []).map((s) =>
                s.id === subtarefaId ? { ...s, estaConcluida: !estaConcluida } : s
              ),
            };
          })
        );
      } else {
        const error = await res.json();
        console.error("Erro ao atualizar subtarefa:", error);
      }
    } catch (err) {
      console.error("Erro:", err);
    }
  }

  // Toggle tarefa entre concluída/pendente
  async function handleToggleTarefa(tarefaId: string, estaConcluida: boolean) {
    const tarefa = tarefas.find((t) => t.id === tarefaId);
    if (!tarefa) return;

    // Se tem subtarefas e quer marcar como concluída, valida
    if (!estaConcluida && (tarefa.subtarefas ?? []).length > 0) {
      const pendentes = (tarefa.subtarefas ?? []).filter((s) => !s.estaConcluida);
      if (pendentes.length > 0) {
        alert(`Você tem ${pendentes.length} subtarefa(s) pendente(s). Conclua todas antes.`);
        return;
      }
    }

    try {
      const res = await fetch(`/api/tarefas/${tarefaId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          estaConcluida: !estaConcluida,
          status: !estaConcluida ? "CONCLUIDA" : "PENDENTE",
          concluidaEm: !estaConcluida ? new Date() : null,
        }),
      });

      if (res.ok) {
        // Atualiza localmente
        setTarefas((prev) =>
          prev.map((t) =>
            t.id === tarefaId
              ? {
                  ...t,
                  estaConcluida: !estaConcluida,
                  status: !estaConcluida ? "CONCLUIDA" : "PENDENTE",
                  concluidaEm: !estaConcluida ? new Date().toISOString() : null,
                }
              : t
          )
        );
      } else {
        const error = await res.json();
        console.error("Erro ao atualizar tarefa:", error);
      }
    } catch (err) {
      console.error("Erro:", err);
    }
  }

  // filter by search query (case-insensitive) - only for "termo" search type
  // For "tag" search, filtering is done by API
  // Also filter events by date and combine with tasks
  const filtered = useMemo(() => {
    let filteredTarefas = tarefas;
    
    if (searchType === "tag") {
      // When searching by tag, results already come filtered from API
      filteredTarefas = tarefas;
    } else {
      // For term search, filter locally
      const term = q.trim().toLowerCase();
      if (term) {
        filteredTarefas = tarefas.filter((t) => {
          return (
            t.titulo.toLowerCase().includes(term) ||
            (t.descricao ?? "").toLowerCase().includes(term)
          );
        });
      }
    }

    // Filter events by date locally (since API returns filtered by date but we need to filter by term)
    let filteredEventos = filterEventosByDate(eventos, date, tz);
    
    // If searching by term, also filter events
    if (searchType !== "tag") {
      const term = q.trim().toLowerCase();
      if (term) {
        filteredEventos = filteredEventos.filter((e) => {
          return (
            e.titulo.toLowerCase().includes(term) ||
            (e.descricao ?? "").toLowerCase().includes(term)
          );
        });
      }
    }

    // Combine tasks and events - wrap them with type info for rendering
    const combined: Array<{ type: "tarefa" | "evento"; data: Tarefa | Evento; id: string }> = [
      ...filteredTarefas.map((t) => ({ type: "tarefa" as const, data: t, id: t.id })),
      ...filteredEventos.map((e) => ({ type: "evento" as const, data: e, id: e.id })),
    ];

    // Sort by start date (for tasks: inicioPrevisto or criadaEm; for events: dataInicio)
    combined.sort((a, b) => {
      const aDate = a.type === "tarefa" 
        ? new Date((a.data as Tarefa).inicioPrevisto || (a.data as Tarefa).criadaEm).getTime()
        : new Date((a.data as Evento).dataInicio).getTime();
      
      const bDate = b.type === "tarefa"
        ? new Date((b.data as Tarefa).inicioPrevisto || (b.data as Tarefa).criadaEm).getTime()
        : new Date((b.data as Evento).dataInicio).getTime();

      return aDate - bDate;
    });

    return combined;
  }, [tarefas, eventos, q, searchType, date, tz]);

  const totalPages = useMemo(() => {
    return Math.max(1, Math.ceil(filtered.length / pageSize));
  }, [filtered.length]);

  const paged = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page]);

  // render page buttons (windowed)
  const renderPageButtons = () => {
    const pages = [];
    const maxButtons = 5;
    let start = Math.max(1, page - Math.floor(maxButtons / 2));
    let end = start + maxButtons - 1;
    if (end > totalPages) {
      end = totalPages;
      start = Math.max(1, end - maxButtons + 1);
    }
    for (let p = start; p <= end; p++) {
      pages.push(
        <button
          key={p}
          type="button"
          className={`${styles.pageBtn} ${p === page ? "active" : ""}`}
          onClick={() => goToPage(p)}
          aria-current={p === page ? "page" : undefined}
        >
          {p}
        </button>
      );
    }
    return pages;
  };

  return (
    <section>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <div style={{ display: "flex", gap: 8 }}>
          <button
            type="button"
            className={styles.buttonGhost}
            onClick={() => changeDateBy(-1)}
            aria-label="Dia anterior"
          >
            ‹ Anterior
          </button>
          <button
            type="button"
            className={styles.buttonGhost}
            onClick={() => changeDateBy(1)}
            aria-label="Próximo dia"
          >
            Próximo ›
          </button>
        </div>

        <div className={styles.dateWrap}>
          <div className={styles.dateLabel}>
            <strong>{DateTime.fromISO(date, { zone: tz }).toLocaleString(DateTime.DATE_FULL)}</strong>
          </div>
          <div className={styles.tzChip} aria-hidden>
            ({tz})
          </div>
        </div>

        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <select
            value={searchType}
            onChange={(e) => {
              setSearchType(e.target.value as "termo" | "tag");
              setPage(1);
            }}
            className={styles.searchInput}
            aria-label="Tipo de busca"
          >
            <option value="termo">Termo</option>
            <option value="tag">Tag</option>
          </select>

          {searchType === "termo" ? (
            <input
              placeholder="Buscar por termo..."
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  setPage(1);
                  fetchForDate(date, 1, q, "termo");
                }
              }}
              className={styles.searchInput}
              aria-label="Pesquisar tarefas por termo"
            />
          ) : (
            <input
              placeholder="Tags separadas por vírgula (ex: trabalho, urgente)"
              value={tagInput}
              onChange={(e) => {
                setTagInput(e.target.value);
                setPage(1);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  setPage(1);
                  fetchForDate(date, 1, tagInput, "tag");
                }
              }}
              className={styles.searchInput}
              aria-label="Pesquisar tarefas por tag"
            />
          )}

          <button
            type="button"
            className={styles.buttonPrimary}
            onClick={() => {
              setPage(1);
              const searchQuery = searchType === "tag" ? tagInput : q;
              fetchForDate(date, 1, searchQuery, searchType);
            }}
            aria-label="Buscar"
          >
            Buscar
          </button>
        </div>
      </div>

      {loading ? (
        <p>Carregando...</p>
      ) : (
        <>
          {/* Botões de ação quando há seleção */}
          {selectedItems.size > 0 && (
            <div className={styles.actionBar}>
              <span>{selectedItems.size} item(ns) selecionado(s)</span>
              <div className={styles.actionButtons}>
                {selectedItems.size === 1 && (
                  <button
                    type="button"
                    className={styles.btnEdit}
                    onClick={() => {
                      // Encontrar o item selecionado
                      const itemId = Array.from(selectedItems)[0];
                      const tarefa = tarefas.find((t) => t.id === itemId);
                      if (tarefa) {
                        openEditForm({ type: "tarefa", data: tarefa });
                      } else {
                        const evento = eventos.find((e) => e.id === itemId);
                        if (evento) {
                          openEditForm({ type: "evento", data: evento });
                        } else {
                          // Procurar subtarefa
                          for (const t of tarefas) {
                            const sub = t.subtarefas?.find((s) => s.id === itemId);
                            if (sub) {
                              openEditForm({
                                type: "subtarefa",
                                data: sub,
                                tarefaId: t.id,
                              });
                              break;
                            }
                          }
                        }
                      }
                    }}
                  >
                    Editar
                  </button>
                )}
                <button
                  type="button"
                  className={styles.btnDelete}
                  onClick={handleDeleteSelected}
                >
                  Excluir
                </button>
              </div>
            </div>
          )}

          <ul className={styles.taskList}>
            {paged.length === 0 ? (
              <li style={{ padding: 12 }}>Nenhum item neste dia.</li>
            ) : (
              paged.map((item) => {
                if (item.type === "tarefa") {
                  const t = item.data as Tarefa;
                  const progress = calcProgress(t);
                  const subtCount = (t.subtarefas ?? []).length;
                  const doneCount = (t.subtarefas ?? []).filter((s) => s.estaConcluida).length;
                  const isExpanded = expandedTasks.has(t.id);

                  const priorityClass = t.prioridade === "ALTA" ? `${styles.badge} ${styles["priority-high"]}` : `${styles.badge} ${styles.solid}`;
                  const statusClass = `${styles.badge} ${styles.status} ${t.status}`;

                  return (
                    <li
                      key={t.id}
                      className={`${styles.taskItem} ${
                        selectedItems.has(t.id) ? styles.selected : ""
                      }`}
                      role="button"
                      tabIndex={0}
                      onClick={(e) => {
                        if ((e.target as HTMLElement).closest("button")) return;
                        toggleItemSelection(t.id, e);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          toggleItemSelection(t.id, e);
                        }
                      }}
                      aria-pressed={selectedItems.has(t.id)}
                      aria-label={`Selecionar tarefa ${t.titulo}`}
                    >
                      <div className={styles.taskTop}>
                        <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
                          <button
                            type="button"
                            className={styles.taskCheckButton}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleTarefa(t.id, t.estaConcluida);
                            }}
                            title={t.estaConcluida ? "Marcar como pendente" : "Marcar como concluída"}
                            aria-label={t.estaConcluida ? "Marcar como pendente" : "Marcar como concluída"}
                          >
                            {t.estaConcluida ? "✓" : "○"}
                          </button>
                          <div>
                            <div className={styles.taskTitle}>{t.titulo}</div>
                            {t.descricao && <div className={styles.taskMeta}>{t.descricao}</div>}
                          </div>
                        </div>

                        <div className={styles.badges}>
                          <div className={priorityClass}>{t.prioridade ?? "NORMAL"}</div>
                          <div className={statusClass}>{t.status}</div>
                        </div>
                      </div>

                      {subtCount > 1 && (
                        <div>
                          <div className={styles.progressWrap} aria-hidden>
                            <div
                              className={styles.progressBar}
                              style={{ width: `${progress}%` }}
                            />
                          </div>
                        </div>
                      )}

                      {subtCount > 0 && isExpanded && (
                        <div className={styles.subtarefasContainer}>
                          <ul className={styles.subtarefasList}>
                            {(t.subtarefas ?? []).map((sub) => (
                              <li
                                key={sub.id}
                                className={`${styles.subtarefaItem} ${
                                  sub.estaConcluida ? styles.concluida : ""
                                } ${selectedItems.has(sub.id) ? styles.selected : ""}`}
                                style={{
                                  cursor: "pointer",
                                  position: "relative",
                                }}
                                role="button"
                                tabIndex={0}
                                onKeyDown={(e) => {
                                  if ((e.target as HTMLElement).closest("button")) return;
                                  if (e.key === "Enter" || e.key === " ") {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    toggleItemSelection(sub.id, e as any);
                                  }
                                }}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if ((e.target as HTMLElement).closest("button")) return;
                                  toggleItemSelection(sub.id, e);
                                }}
                              >
                                <button
                                  type="button"
                                  className={styles.subtarefaCheckbox}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleToggleSubtarefa(t.id, sub.id, sub.estaConcluida);
                                  }}
                                  aria-label={sub.estaConcluida ? "Marcar subtarefa como pendente" : "Marcar subtarefa como concluída"}
                                  title={sub.estaConcluida ? "Marcar como pendente" : "Marcar como concluída"}
                                >
                                  {sub.estaConcluida ? "✓" : "○"}
                                </button>
                                <span className={styles.subtarefaTitulo}>
                                  {sub.titulo}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      <div className={styles.taskFooter}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          {subtCount > 0
                            ? `${doneCount}/${subtCount} subtarefa(s)`
                            : "Sem subtarefas"}

                          {subtCount > 0 && (
                            <button
                              type="button"
                              className={styles.subtarefasToggle}
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleSubtarefas(t.id);
                              }}
                            >
                              {isExpanded ? "▲ Ocultar" : "▼ Mostrar"}
                            </button>
                          )}
                        </div>

                        <div>
                          {subtCount > 1 && <span>{progress}%</span>}
                        </div>
                      </div>
                    </li>
                  );
                } else {
                  // Evento
                  const e = item.data as Evento;
                  const inicioDate = e.dataInicio ? new Date(e.dataInicio).toLocaleString("pt-BR") : "Sem data";
                  const fimDate = e.dataFim ? new Date(e.dataFim).toLocaleString("pt-BR") : "";
                  
                  return (
                    <li
                      key={e.id}
                      className={`${styles.taskItem} ${
                        selectedItems.has(e.id) ? styles.selected : ""
                      }`}
                      role="button"
                      tabIndex={0}
                      onClick={(ev) => {
                        if ((ev.target as HTMLElement).closest("button")) return;
                        toggleItemSelection(e.id, ev);
                      }}
                      onKeyDown={(ev) => {
                        if (ev.key === "Enter" || ev.key === " ") {
                          ev.preventDefault();
                          toggleItemSelection(e.id, ev);
                        }
                      }}
                      aria-pressed={selectedItems.has(e.id)}
                      aria-label={`Selecionar evento ${e.titulo}`}
                    >
                      {/* Checkbox de seleção */}
                      <div className={styles.taskTop}>
                        <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
                          <div style={{ marginTop: 4 }}>📅</div>
                          <div>
                            <div className={styles.taskTitle}>{e.titulo}</div>
                            {e.descricao && <div className={styles.taskMeta}>{e.descricao}</div>}
                            <div className={styles.taskMeta} style={{ fontSize: "0.85em", marginTop: 4 }}>
                              {inicioDate}
                              {fimDate && ` até ${fimDate}`}
                              {e.local && ` • Local: ${e.local}`}
                            </div>
                          </div>
                        </div>

                        <div className={styles.badges}>
                          {e.eRotina && <div className={`${styles.badge} ${styles.solid}`}>Rotina</div>}
                        </div>
                      </div>
                    </li>
                  );
                }
              })
            )}
          </ul>

          {/* pagination (local) */}
          <div className={styles.paginationWrap}>
            <div className={styles.pagination}>
              <button
                type="button"
                className={styles.pageArrow}
                onClick={() => goToPage(page - 1)}
                disabled={page <= 1}
                aria-label="Página anterior"
              >
                ‹
              </button>

              {renderPageButtons()}

              <button
                type="button"
                className={styles.pageArrow}
                onClick={() => goToPage(page + 1)}
                disabled={page >= totalPages}
                aria-label="Próxima página"
              >
                ›
              </button>
            </div>
          </div>

          {/* Modal de edição */}
          {showEditForm && editingItem && (
            <div className={styles.modal} onClick={closeEditForm}>
              <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  className={styles.closeBtn}
                  onClick={closeEditForm}
                  aria-label="Fechar"
                >
                  ✕
                </button>

                {editingItem.type === "tarefa" && (
                  <TaskForm
                    key={editingItem.data.id}
                    defaultZone={tz}
                    tarefaData={editingItem.data}
                    isEditing={true}
                    onCreated={handleUpdateTarefa}
                    onCancel={closeEditForm}
                  />
                )}

                {editingItem.type === "evento" && (
                  <EventForm
                    key={editingItem.data.id}
                    defaultZone={tz}
                    eventoData={editingItem.data}
                    isEditing={true}
                    onCreated={handleUpdateEvento}
                    onCancel={closeEditForm}
                  />
                )}
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}