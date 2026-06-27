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

type ItemTagAssociado = {
  id: string;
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
  frequencia?: "NENHUMA" | "SEMANAL" | "MENSAL";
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
  // ✅ Estado para erros do formulário
  const [submitError, setSubmitError] = useState<string>("");

  const startLocal = convertUTCToLocal(tarefaData?.inicioPrevisto, defaultZone);
  const endLocal = convertUTCToLocal(tarefaData?.fimPrevisto, defaultZone);

  const fallbackDate = initialDate || DateTime.now().setZone(defaultZone).toISODate() || "";

  const {
    register,
    handleSubmit,
    watch,
    control,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    defaultValues: {
      titulo: tarefaData?.titulo ?? "",
      descricao: tarefaData?.descricao ?? "",
      date: startLocal.date || fallbackDate,
      time: startLocal.time || "",
      endDate: endLocal.date || fallbackDate, // ✅ Preenche com data atual
      endTime: endLocal.time || "",
      duracaoEstimadaEmMin: tarefaData?.duracaoEstimadaEmMin ?? 60,
      prioridade: (tarefaData?.prioridade as any) ?? "NORMAL",
      ajusteAutomatico: tarefaData?.ajusteAutomatico ?? false,
      frequencia: (tarefaData?.frequencia as any) ?? "NENHUMA",
    },
  });

  const watched = watch();

  // ✅ Sincroniza endDate com date automaticamente
  useEffect(() => {
    if (watched.date && !endLocal.date) {
      setValue("endDate", watched.date);
    }
  }, [watched.date, endLocal.date, setValue]);

  // ---- Subtarefas ----

  const [subtarefasExistentes, setSubtarefasExistentes] = useState<SubtarefaExistente[]>(
    tarefaData?.subtarefas ?? [],
  );
  const [subtarefasNovas, setSubtarefasNovas] = useState<SubtarefaLocal[]>([]);
  const [novaSubtarefa, setNovaSubtarefa] = useState("");

  async function removerSubtarefaExistente(id: string) {
    if (isEditing) {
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
  const [itemTagsAssociados, setItemTagsAssociados] = useState<ItemTagAssociado[]>([]);
  const [itemTagsParaDeletar, setItemTagsParaDeletar] = useState<Set<string>>(new Set());
  const [tagsParaAssociar, setTagsParaAssociar] = useState<Set<string>>(new Set());
  const [tagsSelecionadas, setTagsSelecionadas] = useState<TagExistente[]>([]);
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
  }, [isEditing, tarefaData?.id, tarefaData]); 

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
    if (!nome) {
      setTagErro("O nome da tag é obrigatório.");
      return;
    }
    if (!/^#[0-9A-Fa-f]{6}$/.test(novaTagCor)) {
      setTagErro("Cor inválida. Use formato hexadecimal (ex: #FF0000).");
      return;
    }
    const repetido =
      tagsExistentes.some((t) => t.nome.toLowerCase() === nome.toLowerCase()) ||
      tagsNovas.some((t) => t.nome.toLowerCase() === nome.toLowerCase());
    if (repetido) {
      setTagErro("Já existe uma tag com este nome.");
      return;
    }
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
      setSubmitError(""); // ✅ Limpa erro anterior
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
            setSubmitError("Fim Previsto deve ser posterior ou igual ao Início Previsto"); // ✅ Erro no form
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
          frequencia: data.frequencia,
        };

        const todasAsSubtarefas = [
    ...subtarefasExistentes.map((s) => ({ 
      id: s.id,
      titulo: s.titulo, 
      ordem: s.ordem,
      estaConcluida: s.estaConcluida 
    })),
    ...subtarefasNovas.map((s) => ({ 
      titulo: s.titulo, 
      ordem: s.ordem 
    })),
  ];

  if (todasAsSubtarefas.length > 0) {
    payload.subtarefas = todasAsSubtarefas;
  }

        console.log("📤 Payload enviado:", payload);

        // ✅ Fazer PUT
        const res = await fetch(`/api/tarefas/${tarefaData.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          let errorMsg = `Erro ao atualizar tarefa: ${res.status}`;
          try {
            const json = JSON.parse(await res.text());
            errorMsg = json.error || json.message || errorMsg;
          } catch {}
          setSubmitError(`Erro: ${errorMsg}`);
          return;
        }

        const updated = await res.json();
        console.log("📥 Resposta do PUT:", updated);


        // ✅ Remover subtarefas deletadas
        if (itemTagsParaDeletar.size > 0) {
          try {
            await Promise.all(
              Array.from(itemTagsParaDeletar).map(async (itemTagId) => {
                const res = await fetch(`/api/itemTag/${itemTagId}`, { method: "DELETE" });
                if (!res.ok) throw new Error(`Erro ao remover tag: ${res.status}`);
              }),
            );
          } catch (err) {
            const message = err instanceof Error ? err.message : String(err);
            setSubmitError(`Erro: ${message}`);
            return;
          }
        }

        // ✅ Associar novas tags
        const tagIdsNovasParaAssociar = [
          ...idsTagsCriadas,
          ...Array.from(tagsParaAssociar),
        ];
        if (tagIdsNovasParaAssociar.length > 0) {
          try {
            await Promise.all(
              tagIdsNovasParaAssociar.map(async (tagId) => {
                const res = await fetch("/api/itemTag", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ tagId, tarefaId: tarefaData.id }),
                });
                if (!res.ok) throw new Error(`Erro ao associar tag: ${res.status}`);
              }),
            );
          } catch (err) {
            const message = err instanceof Error ? err.message : String(err);
            setSubmitError(`Erro: ${message}`);
            return;
          }
        }

        // ✅ NOVO: Refazer fetch da tarefa completa com subtarefas
        try {
          const resFresh = await fetch(`/api/tarefas/${tarefaData.id}`, {
            method: "GET",
          });

          if (resFresh.ok) {
            const tarefaCompleta = await resFresh.json();
            console.log("✅ Tarefa completa com subtarefas:", tarefaCompleta);
            onCreated?.(tarefaCompleta); // ✅ Passar a tarefa completa
          } else {
            onCreated?.(updated); // Fallback
          }
        } catch (err) {
          console.error("Erro ao refazer fetch da tarefa:", err);
          onCreated?.(updated); // Fallback
        }
        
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
          frequencia: data.frequencia,
          subtarefas: subtarefasNovas.length > 0 ? subtarefasNovas : undefined,
        };

        const res = await fetch("/api/tarefas", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          let errorMsg = `Erro ao criar tarefa: ${res.status}`;
          try {
            const json = JSON.parse(await res.text());
            errorMsg = json.error || errorMsg;
          } catch {}
          setSubmitError(`Erro: ${errorMsg}`);
          return;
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
      setSubmitError(`Erro ao salvar tarefa: ${(err as Error).message}`); // ✅ Erro no form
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

  const validation = validateStartEnd();

  return (
    <form onSubmit={handleSubmit(onSubmit)} className={styles.container}>
      <div className={styles.formGrid}>

        {/* ✅ Erro geral do formulário */}
        {submitError && (
          <div className={`${styles.field} ${styles.full}`}>
            <div className={styles.errorAlert}>{submitError}</div>
          </div>
        )}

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
          <input type="date" className={styles.control} {...register("date")} />
          <div className={styles.hint}>Se preenchido, Fim Previsto será requerido.</div>
        </div>

        <div className={styles.field}>
          <label>Início Previsto - Hora</label>
          <input type="time" className={styles.control} {...register("time")} />
        </div>

        {/* Fim Previsto */}
        <div className={styles.field}>
          <label>Fim Previsto - Data</label>
          <input type="date" className={styles.control} {...register("endDate")} />
        </div>

        <div className={styles.field}>
          <label>Fim Previsto - Hora</label>
          <input type="time" className={styles.control} {...register("endTime")} />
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
            <option value="SEMANAL">SEMANAL</option>
            <option value="MENSAL">MENSAL</option>
          </select>
        </div>

        {/* Subtarefas */}
        <div className={`${styles.field} ${styles.full}`}>
          <label>Subtarefas</label>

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
                if (e.key === "Enter") {
                  e.preventDefault();
                  adicionarSubtarefa();
                }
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

          <div className={styles.tagNovaInput}>
            <input
              type="text"
              placeholder="Nome da nova tag..."
              value={novaTagNome}
              onChange={(e) => {
                setNovaTagNome(e.target.value);
                setTagErro("");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  adicionarTagNova();
                }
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
        {!validation.valid && (
          <div className={`${styles.field} ${styles.full}`}>
            <div className={styles.error}>{validation.message}</div>
          </div>
        )}

        {/* Controls */}
        <div className={styles.controls}>
          <button type="button" className={styles.btnSecondary} onClick={() => onCancel?.()}>
            Cancelar
          </button>
          <button
            type="submit"
            className={styles.btnPrimary}
            disabled={isSubmitting || !validation.valid}
          >
            {isSubmitting ? "Salvando..." : isEditing ? "Atualizar tarefa" : "Criar tarefa"}
          </button>
        </div>

      </div>
    </form>
  );
}

