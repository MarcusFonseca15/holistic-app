"use client";

import React, { useState, useEffect } from "react";
import { useForm, Controller, type SubmitHandler } from "react-hook-form";
import { DateTime } from "luxon";
import styles from "./TaskForm.module.scss";

// ---- Types ----

type SubtarefaLocal = {
  titulo: string;
  ordem: number;
};

type SubtarefaExistente = {
  id: string;
  titulo: string;
  estaConcluida?: boolean;
  ordem?: number;
};

type TagExistente = {
  id: string;
  nome: string;
  cor: string;
};

type TagNova = {
  nome: string;
  cor: string;
};

// itemTag retornado pela rota /api/itemTag/porItem
type ItemTagAssociado = {
  id: string; // id do itemTag
  tagId: string;
  tag: TagExistente;
};

type TarefaData = {
  id: string;
  titulo: string;
  descricao?: string | null;
  inicioPrevisto?: string | null;
  fimPrevisto?: string | null;
  duracaoEstimadaEmMin?: number | null;
  prioridade?: string | null;
  ajusteAutomatico?: boolean;
  eRotina?: boolean;
  frequencia?: string | null;
  subtarefas?: SubtarefaExistente[];
};

type FormValues = {
  titulo: string;
  descricao?: string;
  date: string;
  time?: string;
  endDate?: string;
  endTime?: string;
  duracaoEstimadaEmMin?: number | null;
  prioridade?: "BAIXA" | "NORMAL" | "ALTA";
  ajusteAutomatico?: boolean;
  frequencia?: "NENHUMA" | "DIARIA" | "SEMANAL" | "MENSAL";
};

// ---- Helpers ----

function convertUTCToLocal(isoString: string | null | undefined, zone: string) {
  if (!isoString) return { date: "", time: "" };
  try {
    const dt = DateTime.fromISO(isoString, { zone: "utc" }).setZone(zone);
    return {
      date: dt.toISODate() ?? "",
      time: dt.toFormat("HH:mm"),
    };
  } catch {
    return { date: "", time: "" };
  }
}

// ---- Component ----

export default function TaskForm({
  defaultZone = Intl.DateTimeFormat().resolvedOptions().timeZone,
  initialDate,
  tarefaData,
  isEditing = false,
  onCreated,
  onCancel,
}: {
  defaultZone?: string;
  initialDate?: string;
  tarefaData?: TarefaData;
  isEditing?: boolean;
  onCreated?: (created: any) => void;
  onCancel?: () => void;
}) {
  // Converte datas da tarefa existente de UTC para o timezone local
  const startLocal = convertUTCToLocal(tarefaData?.inicioPrevisto, defaultZone);
  const endLocal = convertUTCToLocal(tarefaData?.fimPrevisto, defaultZone);

  const {
    register,
    handleSubmit,
    watch,
    control,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    defaultValues: {
      titulo: tarefaData?.titulo ?? "",
      descricao: tarefaData?.descricao ?? "",
      date: startLocal.date || initialDate || DateTime.now().setZone(defaultZone).toISODate() || "",
      time: startLocal.time || "",
      endDate: endLocal.date || "",
      endTime: endLocal.time || "",
      duracaoEstimadaEmMin: tarefaData?.duracaoEstimadaEmMin ?? 60,
      prioridade: (tarefaData?.prioridade as any) ?? "NORMAL",
      ajusteAutomatico: tarefaData?.ajusteAutomatico ?? false,
      frequencia: (tarefaData?.frequencia as any) ?? "NENHUMA",
    },
  });

  const watched = watch();

  // ---- Subtarefas ----

  // Existentes (carregadas da tarefa) — podem ser deletadas
  const [subtarefasExistentes, setSubtarefasExistentes] = useState<SubtarefaExistente[]>(
    tarefaData?.subtarefas ?? [],
  );
  // Novas adicionadas localmente no form
  const [subtarefasNovas, setSubtarefasNovas] = useState<SubtarefaLocal[]>([]);
  const [novaSubtarefa, setNovaSubtarefa] = useState("");

  async function removerSubtarefaExistente(id: string) {
    if (isEditing) {
      // Deleta imediatamente na API
      await fetch(`/api/subtarefas/${id}`, { method: "DELETE" });
    }
    setSubtarefasExistentes((prev) => prev.filter((s) => s.id !== id));
  }

  function adicionarSubtarefa() {
    const titulo = novaSubtarefa.trim();
    if (!titulo) return;
    const ordemBase = subtarefasExistentes.length + subtarefasNovas.length + 1;
    setSubtarefasNovas((prev) => [...prev, { titulo, ordem: ordemBase }]);
    setNovaSubtarefa("");
  }

  function removerSubtarefaNova(index: number) {
    setSubtarefasNovas((prev) =>
      prev
        .filter((_, i) => i !== index)
        .map((s, i) => ({ ...s, ordem: subtarefasExistentes.length + i + 1 })),
    );
  }

  // ---- Tags ----

  const [tagsExistentes, setTagsExistentes] = useState<TagExistente[]>([]);
  const [loadingTags, setLoadingTags] = useState(true);

  // Em modo edição: itemTags já associados à tarefa
  const [itemTagsAssociados, setItemTagsAssociados] = useState<ItemTagAssociado[]>([]);
  // IDs de itemTags marcados para desassociar (deletar)
  const [itemTagsParaDeletar, setItemTagsParaDeletar] = useState<Set<string>>(new Set());
  // IDs de tags existentes selecionadas para associar no modo edição
  const [tagsParaAssociar, setTagsParaAssociar] = useState<Set<string>>(new Set());

  // Em modo criação: tags selecionadas nos chips
  const [tagsSelecionadas, setTagsSelecionadas] = useState<TagExistente[]>([]);

  // Tags novas a criar (ambos os modos)
  const [tagsNovas, setTagsNovas] = useState<TagNova[]>([]);
  const [novaTagNome, setNovaTagNome] = useState("");
  const [novaTagCor, setNovaTagCor] = useState("#5843FF");
  const [tagErro, setTagErro] = useState("");

  useEffect(() => {
    async function fetchTags() {
      try {
        const res = await fetch("/api/tags");
        if (res.ok) setTagsExistentes(await res.json());
      } catch (err) {
        console.error("Erro ao carregar tags:", err);
      } finally {
        setLoadingTags(false);
      }
    }
    fetchTags();
  }, []);

  useEffect(() => {
    if (!isEditing || !tarefaData?.id) return;
    async function fetchTagsAssociadas() {
      try {
        const res = await fetch(`/api/itemTag/porItem?tarefaId=${tarefaData!.id}`);
        if (res.ok) {
          const associadas = await res.json();
          setItemTagsAssociados(associadas);
        }
      } catch (err) {
        console.error("Erro ao carregar tags associadas:", err);
      }
    }
    setItemTagsParaDeletar(new Set());
    setTagsParaAssociar(new Set());
    fetchTagsAssociadas();
  }, [isEditing, tarefaData?.id]);

  // Modo edição: toggle desassociação ou associação de tag existente
  function toggleDesassociarTag(itemTagId: string) {
    setItemTagsParaDeletar((prev) => {
      const next = new Set(prev);
      if (next.has(itemTagId)) next.delete(itemTagId);
      else next.add(itemTagId);
      return next;
    });
  }

  function toggleTagExistente(tag: TagExistente) {
    if (isEditing) {
      const associacaoAtual = itemTagsAssociados.find((it) => it.tagId === tag.id);
      if (associacaoAtual) {
        const jaMarcadaParaRemover = itemTagsParaDeletar.has(associacaoAtual.id);

        setItemTagsParaDeletar((prev) => {
          const next = new Set(prev);
          if (jaMarcadaParaRemover) next.delete(associacaoAtual.id);
          else next.add(associacaoAtual.id);
          return next;
        });
        return;
      }

      setTagsParaAssociar((prev) => {
        const next = new Set(prev);
        if (next.has(tag.id)) next.delete(tag.id);
        else next.add(tag.id);
        return next;
      });
      return;
    }

    setTagsSelecionadas((prev) => {
      const jaSelecionada = prev.some((t) => t.id === tag.id);
      return jaSelecionada ? prev.filter((t) => t.id !== tag.id) : [...prev, tag];
    });
  }

  function adicionarTagNova() {
    const nome = novaTagNome.trim();
    setTagErro("");
    if (!nome) { setTagErro("O nome da tag é obrigatório."); return; }
    if (!/^#[0-9A-Fa-f]{6}$/.test(novaTagCor)) {
      setTagErro("Cor inválida. Use formato hexadecimal (ex: #FF0000).");
      return;
    }
    const repetido =
      tagsExistentes.some((t) => t.nome.toLowerCase() === nome.toLowerCase()) ||
      tagsNovas.some((t) => t.nome.toLowerCase() === nome.toLowerCase());
    if (repetido) { setTagErro("Já existe uma tag com este nome."); return; }
    setTagsNovas((prev) => [...prev, { nome, cor: novaTagCor }]);
    setNovaTagNome("");
    setNovaTagCor("#5843FF");
  }

  function removerTagNova(index: number) {
    setTagsNovas((prev) => prev.filter((_, i) => i !== index));
  }

  // ---- Date validation ----

  const validateStartEnd = (): { valid: boolean; message?: string } => {
    const zone = defaultZone;
    const hasStartDate = !!(watched.date && watched.date.trim());
    const hasStartTime = !!(watched.time && watched.time.trim());
    const hasStart = hasStartDate || hasStartTime;

    if (!hasStart) return { valid: true };

    const startDatePart = hasStartDate
      ? watched.date!
      : DateTime.now().setZone(zone).toISODate();
    const startTimePart = hasStartTime ? watched.time! : "00:00:00";
    const startDt = DateTime.fromISO(`${startDatePart}T${startTimePart}`, { zone }).set({ millisecond: 0 });

    if (!startDt.isValid) return { valid: false, message: "Início Previsto inválido" };

    const hasEndDate = !!(watched.endDate && watched.endDate.trim());
    const hasEndTime = !!(watched.endTime && watched.endTime.trim());
    const hasEnd = hasEndDate || hasEndTime;

    if (!hasEnd) return { valid: false, message: "Se Início Previsto for preenchido, informe Fim Previsto" };

    const endDatePart = hasEndDate ? watched.endDate! : startDatePart;
    const endTimePart = hasEndTime ? watched.endTime! : hasStartTime ? watched.time! : "23:59:59.999";
    const endDt = DateTime.fromISO(`${endDatePart}T${endTimePart}`, { zone });

    if (!endDt.isValid) return { valid: false, message: "Fim Previsto inválido" };
    if (endDt < startDt) return { valid: false, message: "Fim Previsto deve ser posterior ou igual ao Início Previsto." };

    return { valid: true };
  };

  // ---- Submit ----

  const onSubmit: SubmitHandler<FormValues> = async (data) => {
    try {
      const zone = defaultZone;

      const startLocalIso = data.time && data.time.trim()
        ? `${data.date}T${data.time}`
        : `${data.date}T00:00:00`;
      const startDt = DateTime.fromISO(startLocalIso, { zone }).set({ millisecond: 0 });
      const startUtcIso = startDt.toUTC().toISO({ suppressMilliseconds: false });

      let endUtcIso: string | null = null;
      if (data.endDate || data.endTime) {
        const endDate = data.endDate ?? data.date;
        const endTime = data.endTime ?? data.time ? data.endTime ?? data.time : "23:59:59.999";
        const endDt = DateTime.fromISO(`${endDate}T${endTime}`, { zone });
        if (endDt.isValid) {
          const endDtWithMs = endDt.set({ millisecond: 999 });
          if (endDtWithMs < startDt) {
            alert("Fim Previsto deve ser posterior ou igual ao Início Previsto");
            return;
          }
          endUtcIso = endDtWithMs.toUTC().toISO({ suppressMilliseconds: false });
        }
      }

      // Criar tags novas antes de salvar a tarefa
      const idsTagsCriadas: string[] = [];
      for (const tag of tagsNovas) {
        const res = await fetch("/api/tags", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(tag),
        });
        if (res.ok) {
          const criada = await res.json();
          idsTagsCriadas.push(criada.id);
        }
      }

      if (isEditing && tarefaData?.id) {
        // ---- MODO EDIÇÃO ----
        const payload: any = {
          titulo: data.titulo,
          descricao: data.descricao || "",
          inicioPrevisto: startUtcIso,
          fimPrevisto: endUtcIso,
          prioridade: data.prioridade,
          ajusteAutomatico: !!data.ajusteAutomatico,
          eRotina: false,
          frequencia: data.frequencia,
          // Subtarefas novas são sincronizadas via AtualizarTarefaSchema
          subtarefas: subtarefasNovas.length > 0
            ? subtarefasNovas.map((s) => ({ titulo: s.titulo, ordem: s.ordem }))
            : undefined,
        };

        const res = await fetch(`/api/tarefas/${tarefaData.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          const text = await res.text();
          throw new Error(text || `Erro ao atualizar tarefa: ${res.status}`);
        }

        const updated = await res.json();

        // Desassociar tags marcadas para remoção
        if (itemTagsParaDeletar.size > 0) {
          const removals = await Promise.all(
            Array.from(itemTagsParaDeletar).map(async (itemTagId) => {
              const res = await fetch(`/api/itemTag/${itemTagId}`, { method: "DELETE" });
              if (!res.ok) {
                const text = await res.text();
                throw new Error(text || `Erro ao remover tag: ${res.status}`);
              }
              return res;
            }),
          );
          if (removals.length === 0) {
            throw new Error("Nenhuma remoção de tag foi aplicada.");
          }
        }

        const tagIdsNovasParaAssociar = [
          ...idsTagsCriadas,
          ...Array.from(tagsParaAssociar),
        ];
        if (tagIdsNovasParaAssociar.length > 0) {
          await Promise.all(
            tagIdsNovasParaAssociar.map(async (tagId) => {
              const res = await fetch("/api/itemTag", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ tagId, tarefaId: tarefaData.id }),
              });
              if (!res.ok) {
                const text = await res.text();
                throw new Error(text || `Erro ao associar tag: ${res.status}`);
              }
              return res;
            }),
          );
        }

        onCreated?.(updated);
      } else {
        // ---- MODO CRIAÇÃO ----
        const tagIds = [
          ...tagsSelecionadas.map((t) => t.id),
          ...idsTagsCriadas,
        ];

        const payload: any = {
          titulo: data.titulo,
          descricao: data.descricao || "",
          inicioPrevisto: startUtcIso,
          fimPrevisto: endUtcIso,
          prioridade: data.prioridade,
          ajusteAutomatico: !!data.ajusteAutomatico,
          eRotina: false,
          frequencia: data.frequencia,
          subtarefas: subtarefasNovas.length > 0 ? subtarefasNovas : undefined,
        };

        const res = await fetch("/api/tarefas", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          const text = await res.text();
          throw new Error(text || `Erro ao criar tarefa: ${res.status}`);
        }

        const created = await res.json();

        if (tagIds.length > 0) {
          await Promise.all(
            tagIds.map((tagId) =>
              fetch("/api/itemTag", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ tagId, tarefaId: created.id }),
              }),
            ),
          );
        }

        onCreated?.(created);
      }
    } catch (err) {
      console.error(err);
      alert("Erro ao salvar tarefa. Veja console para detalhes.");
    }
  };

  // ---- Toggle boolean helper ----

  function ToggleBoolean({
    name,
    value,
    onChange,
  }: {
    name: string;
    value: boolean;
    onChange: (v: boolean) => void;
  }) {
    return (
      <div className={styles.row} role="group" aria-label={name}>
        <button
          type="button"
          className={styles.btnSecondary}
          onClick={() => onChange(true)}
          style={{
            background: value ? "linear-gradient(180deg, #5843FF 0%, #472fe6 100%)" : undefined,
            color: value ? "#fff" : undefined,
          }}
        >
          Sim
        </button>
        <button
          type="button"
          className={styles.btnSecondary}
          onClick={() => onChange(false)}
          style={{
            background: !value ? "linear-gradient(180deg, #5843FF 0%, #472fe6 100%)" : undefined,
            color: !value ? "#fff" : undefined,
          }}
        >
          Não
        </button>
      </div>
    );
  }

  // ---- Render ----

  return (
    <form onSubmit={handleSubmit(onSubmit)} className={styles.container}>
      <div className={styles.formGrid}>

        {/* Título */}
        <div className={`${styles.field} ${styles.full}`}>
          <label>Título *</label>
          <input type="text" {...register("titulo", { required: "Título é obrigatório" })} />
          {errors.titulo && <div className={styles.error}>{(errors.titulo as any).message}</div>}
        </div>

        {/* Descrição */}
        <div className={`${styles.field} ${styles.full}`}>
          <label>Descrição</label>
          <textarea {...register("descricao")} />
        </div>

        {/* Início Previsto */}
        <div className={styles.field}>
          <label>Início Previsto - Data</label>
          <input type="date" className={styles.control} {...register("date")} defaultValue={watch("date") || ""} />
          <div className={styles.hint}>Se preenchido, Fim Previsto será requerido.</div>
        </div>

        <div className={styles.field}>
          <label>Início Previsto - Hora</label>
          <input type="time" className={styles.control} {...register("time")} defaultValue={watch("time") || ""} />
        </div>

        {/* Fim Previsto */}
        <div className={styles.field}>
          <label>Fim Previsto - Data</label>
          <input type="date" className={styles.control} {...register("endDate")} defaultValue={watch("endDate") || ""} />
        </div>

        <div className={styles.field}>
          <label>Fim Previsto - Hora</label>
          <input type="time" className={styles.control} {...register("endTime")} defaultValue={watch("endTime") || ""} />
        </div>

        {/* Prioridade */}
        <div className={styles.field}>
          <label>Prioridade</label>
          <select {...register("prioridade")}>
            <option value="BAIXA">BAIXA</option>
            <option value="NORMAL">NORMAL</option>
            <option value="ALTA">ALTA</option>
          </select>
        </div>

        {/* Ajuste Automático */}
        <div className={styles.field}>
          <label>Ajuste Automático</label>
          <Controller
            control={control}
            name="ajusteAutomatico"
            render={({ field: { value, onChange } }) => (
              <ToggleBoolean name="ajusteAutomatico" value={!!value} onChange={onChange} />
            )}
          />
        </div>

        {/* Frequência */}
        <div className={styles.field}>
          <label>Frequência</label>
          <select {...register("frequencia")}>
            <option value="NENHUMA">NENHUMA</option>
            <option value="DIARIA">DIÁRIA</option>
            <option value="SEMANAL">SEMANAL</option>
            <option value="MENSAL">MENSAL</option>
          </select>
        </div>

        {/* Subtarefas */}
        <div className={`${styles.field} ${styles.full}`}>
          <label>Subtarefas</label>

          {/* Existentes (modo edição) */}
          {subtarefasExistentes.length > 0 && (
            <ul className={styles.subtarefaLista}>
              {subtarefasExistentes.map((s) => (
                <li key={s.id} className={styles.subtarefaItem}>
                  <span className={styles.subtarefaOrdem}>{s.ordem}.</span>
                  <span className={styles.subtarefaTitulo}>{s.titulo}</span>
                  {s.estaConcluida && (
                    <span className={styles.subtarefaConcluida}>✓</span>
                  )}
                  <button
                    type="button"
                    className={styles.subtarefaRemover}
                    onClick={() => removerSubtarefaExistente(s.id)}
                    aria-label="Remover subtarefa"
                  >
                    ✕
                  </button>
                </li>
              ))}
            </ul>
          )}

          {/* Novas adicionadas no form */}
          {subtarefasNovas.length > 0 && (
            <ul className={styles.subtarefaLista}>
              {subtarefasNovas.map((s, i) => (
                <li key={i} className={`${styles.subtarefaItem} ${styles.subtarefaNova}`}>
                  <span className={styles.subtarefaOrdem}>{s.ordem}.</span>
                  <span className={styles.subtarefaTitulo}>{s.titulo}</span>
                  <span className={styles.subtarefaNovaLabel}>nova</span>
                  <button
                    type="button"
                    className={styles.subtarefaRemover}
                    onClick={() => removerSubtarefaNova(i)}
                    aria-label="Remover subtarefa"
                  >
                    ✕
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className={styles.subtarefaInput}>
            <input
              type="text"
              placeholder="Nova subtarefa..."
              value={novaSubtarefa}
              onChange={(e) => setNovaSubtarefa(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") { e.preventDefault(); adicionarSubtarefa(); }
              }}
            />
            <button type="button" className={styles.btnSecondary} onClick={adicionarSubtarefa}>
              + Adicionar
            </button>
          </div>
          <div className={styles.hint}>Pressione Enter ou clique em "+ Adicionar".</div>
        </div>

        {/* Tags */}
        <div className={`${styles.field} ${styles.full}`}>
          <label>Tags</label>

          {loadingTags && <div className={styles.hint}>Carregando tags...</div>}

          {/* Modo edição: chips de todas as tags, marcando associações atuais e novas */}
          {isEditing && !loadingTags && tagsExistentes.length > 0 && (
            <div className={styles.tagExistentesLista}>
              {tagsExistentes.map((tag) => {
                const associacaoAtual = itemTagsAssociados.find((it) => it.tagId === tag.id);
                const marcadaParaRemover = associacaoAtual ? itemTagsParaDeletar.has(associacaoAtual.id) : false;
                const selecionadaParaAssociar = tagsParaAssociar.has(tag.id);
                const estaAssociada = Boolean(associacaoAtual) && !marcadaParaRemover;
                const estaAtiva = selecionadaParaAssociar || estaAssociada;

                return (
                  <button
                    key={tag.id}
                    type="button"
                    className={`${styles.tagChip} ${marcadaParaRemover ? styles.tagChipRemover : estaAtiva ? styles.tagChipSelecionada : ""}`}
                    style={{ "--tag-cor": tag.cor } as React.CSSProperties}
                    onClick={() => toggleTagExistente(tag)}
                    aria-pressed={estaAtiva}
                    title={
                      marcadaParaRemover
                        ? "Clique para manter esta tag"
                        : associacaoAtual
                          ? "Clique para remover esta tag"
                          : (selecionadaParaAssociar ? "Clique para remover a associação pendente" : "Clique para associar esta tag")
                    }
                  >
                    <span className={styles.tagDot} style={{ background: tag.cor }} />
                    {tag.nome}
                    {marcadaParaRemover ? (
                      <span className={styles.tagRemoverLabel}>✕ remover</span>
                    ) : estaAtiva ? (
                      <span className={styles.tagCheck}>✓</span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          )}

          {/* Modo criação: chips de todas as tags para selecionar */}
          {!isEditing && !loadingTags && tagsExistentes.length > 0 && (
            <div className={styles.tagExistentesLista}>
              {tagsExistentes.map((tag) => {
                const selecionada = tagsSelecionadas.some((t) => t.id === tag.id);
                return (
                  <button
                    key={tag.id}
                    type="button"
                    className={`${styles.tagChip} ${selecionada ? styles.tagChipSelecionada : ""}`}
                    style={{ "--tag-cor": tag.cor } as React.CSSProperties}
                    onClick={() => toggleTagExistente(tag)}
                    aria-pressed={selecionada}
                  >
                    <span className={styles.tagDot} style={{ background: tag.cor }} />
                    {tag.nome}
                    {selecionada && <span className={styles.tagCheck}>✓</span>}
                  </button>
                );
              })}
            </div>
          )}

          {!loadingTags && tagsExistentes.length === 0 && (
            <div className={styles.hint}>Nenhuma tag cadastrada ainda.</div>
          )}

          {/* Tags novas adicionadas localmente */}
          {tagsNovas.length > 0 && (
            <ul className={styles.subtarefaLista} style={{ marginTop: 10 }}>
              {tagsNovas.map((t, i) => (
                <li key={i} className={styles.subtarefaItem}>
                  <span className={styles.tagDotInline} style={{ background: t.cor }} />
                  <span className={styles.subtarefaTitulo}>{t.nome}</span>
                  <span className={styles.tagCorLabel}>{t.cor}</span>
                  <button
                    type="button"
                    className={styles.subtarefaRemover}
                    onClick={() => removerTagNova(i)}
                    aria-label="Remover tag"
                  >
                    ✕
                  </button>
                </li>
              ))}
            </ul>
          )}

          {/* Input para criar nova tag */}
          <div className={styles.tagNovaInput}>
            <input
              type="text"
              placeholder="Nome da nova tag..."
              value={novaTagNome}
              onChange={(e) => { setNovaTagNome(e.target.value); setTagErro(""); }}
              onKeyDown={(e) => {
                if (e.key === "Enter") { e.preventDefault(); adicionarTagNova(); }
              }}
            />
            <div className={styles.tagCorWrapper}>
              <input
                type="color"
                value={novaTagCor}
                onChange={(e) => setNovaTagCor(e.target.value)}
                className={styles.tagCorPicker}
                title="Escolher cor"
              />
              <span className={styles.tagCorHex}>{novaTagCor}</span>
            </div>
            <button type="button" className={styles.btnSecondary} onClick={adicionarTagNova}>
              + Criar tag
            </button>
          </div>
          {tagErro && <div className={styles.error}>{tagErro}</div>}
          <div className={styles.hint}>
            {isEditing
              ? "Clique em tags existentes para associar ou remover no momento do salvamento."
              : "Selecione tags existentes ou crie novas. As novas serão salvas ao criar a tarefa."}
          </div>
        </div>

        {/* Erro de validação de datas */}
        {(() => {
          const v = validateStartEnd();
          if (!v.valid) {
            return (
              <div className={`${styles.field} ${styles.full}`}>
                <div className={styles.error}>{v.message}</div>
              </div>
            );
          }
          return null;
        })()}

        {/* Controls */}
        <div className={styles.controls}>
          <button type="button" className={styles.btnSecondary} onClick={() => onCancel?.()}>
            Cancelar
          </button>
          <button
            type="submit"
            className={styles.btnPrimary}
            disabled={isSubmitting || !validateStartEnd().valid}
          >
            {isSubmitting ? "Salvando..." : isEditing ? "Atualizar tarefa" : "Criar tarefa"}
          </button>
        </div>

      </div>
    </form>
  );
}