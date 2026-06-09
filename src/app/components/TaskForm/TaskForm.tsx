"use client";

import React, { useState, useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { DateTime } from "luxon";
import styles from "./TaskForm.module.scss";

type SubtarefaLocal = {
  titulo: string;
  ordem: number;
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

export default function TaskForm({
  defaultZone = Intl.DateTimeFormat().resolvedOptions().timeZone,
  initialDate,
  onCreated,
  onCancel,
}: {
  defaultZone?: string;
  initialDate?: string;
  onCreated?: (created: any) => void;
  onCancel?: () => void;
}) {
  const {
    register,
    handleSubmit,
    watch,
    control,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    defaultValues: {
      titulo: "",
      descricao: "",
      date: initialDate ?? DateTime.now().setZone(defaultZone).toISODate(),
      time: "",
      endDate: initialDate ?? DateTime.now().setZone(defaultZone).toISODate(),
      endTime: "",
      duracaoEstimadaEmMin: 60,
      prioridade: "NORMAL",
      ajusteAutomatico: false,
      frequencia: "NENHUMA",
    },
  });

  const watched = watch();

  // --- Subtarefas state ---
  const [subtarefas, setSubtarefas] = useState<SubtarefaLocal[]>([]);
  const [novaSubtarefa, setNovaSubtarefa] = useState("");

  function adicionarSubtarefa() {
    const titulo = novaSubtarefa.trim();
    if (!titulo) return;
    setSubtarefas((prev) => [...prev, { titulo, ordem: prev.length + 1 }]);
    setNovaSubtarefa("");
  }

  function removerSubtarefa(index: number) {
    setSubtarefas((prev) =>
      prev
        .filter((_, i) => i !== index)
        .map((s, i) => ({ ...s, ordem: i + 1 })),
    );
  }

  // --- Tags state ---
  const [tagsExistentes, setTagsExistentes] = useState<TagExistente[]>([]);
  const [loadingTags, setLoadingTags] = useState(true);
  const [tagsSelecionadas, setTagsSelecionadas] = useState<TagExistente[]>([]);
  const [tagsNovas, setTagsNovas] = useState<TagNova[]>([]);
  const [novaTagNome, setNovaTagNome] = useState("");
  const [novaTagCor, setNovaTagCor] = useState("#5843FF");
  const [tagErro, setTagErro] = useState("");

  useEffect(() => {
    async function fetchTags() {
      try {
        const res = await fetch("/api/tags");
        if (res.ok) {
          const data = await res.json();
          setTagsExistentes(data);
        }
      } catch (err) {
        console.error("Erro ao carregar tags:", err);
      } finally {
        setLoadingTags(false);
      }
    }
    fetchTags();
  }, []);

  function toggleTagExistente(tag: TagExistente) {
    setTagsSelecionadas((prev) => {
      const jaSelecionada = prev.some((t) => t.id === tag.id);
      return jaSelecionada
        ? prev.filter((t) => t.id !== tag.id)
        : [...prev, tag];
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
    const nomeRepetidoExistente = tagsExistentes.some(
      (t) => t.nome.toLowerCase() === nome.toLowerCase(),
    );
    const nomeRepetidoNova = tagsNovas.some(
      (t) => t.nome.toLowerCase() === nome.toLowerCase(),
    );
    if (nomeRepetidoExistente || nomeRepetidoNova) {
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

  // --- Date validation ---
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
    const startDt = DateTime.fromISO(`${startDatePart}T${startTimePart}`, {
      zone,
    }).set({ millisecond: 0 });

    if (!startDt.isValid)
      return { valid: false, message: "Início Previsto inválido" };

    const hasEndDate = !!(watched.endDate && watched.endDate.trim());
    const hasEndTime = !!(watched.endTime && watched.endTime.trim());
    const hasEnd = hasEndDate || hasEndTime;

    if (!hasEnd) {
      return {
        valid: false,
        message: "Se Início Previsto for preenchido, informe Fim Previsto",
      };
    }

    const endDatePart = hasEndDate ? watched.endDate! : startDatePart;
    const endTimePart = hasEndTime
      ? watched.endTime!
      : hasStartTime
        ? watched.time!
        : "23:59:59.999";
    const endDt = DateTime.fromISO(`${endDatePart}T${endTimePart}`, { zone });

    if (!endDt.isValid)
      return { valid: false, message: "Fim Previsto inválido" };
    if (endDt < startDt) {
      return {
        valid: false,
        message: "Fim Previsto deve ser posterior ou igual ao Início Previsto.",
      };
    }

    return { valid: true };
  };

  // --- Submit ---
  const onSubmit = async (data: FormValues) => {
    try {
      const zone = defaultZone;

      const startLocalIso =
        data.time && data.time.trim()
          ? `${data.date}T${data.time}`
          : `${data.date}T00:00:00`;
      const startDt = DateTime.fromISO(startLocalIso, { zone }).set({
        millisecond: 0,
      });
      const startUtcIso = startDt.toUTC().toISO({ suppressMilliseconds: false });

      let endUtcIso: string | null = null;

      if (data.endDate || data.endTime) {
        const endDate = data.endDate ?? data.date;
        const endTime =
          data.endTime ?? data.time
            ? data.endTime ?? data.time
            : "23:59:59.999";
        const endDt = DateTime.fromISO(`${endDate}T${endTime}`, { zone });

        if (!endDt.isValid) {
          endUtcIso = null;
        } else {
          const endDtWithMs = endDt.set({ millisecond: 999 });
          if (endDtWithMs < startDt) {
            alert("Fim Previsto deve ser posterior ou igual ao Início Previsto");
            return;
          }
          endUtcIso = endDtWithMs.toUTC().toISO({ suppressMilliseconds: false });
        }
      }

      // Criar tags novas antes de criar a tarefa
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
        subtarefas: subtarefas.length > 0 ? subtarefas : undefined,
      };

      console.log(payload);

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

      // Associar tags à tarefa criada via ItemTag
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
    } catch (err) {
      console.error(err);
      alert("Erro ao criar tarefa. Veja console para detalhes.");
    }
  };

  // --- Toggle boolean helper ---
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
            background: value
              ? "linear-gradient(180deg, #5843FF 0%, #472fe6 100%)"
              : undefined,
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
            background: !value
              ? "linear-gradient(180deg, #5843FF 0%, #472fe6 100%)"
              : undefined,
            color: !value ? "#fff" : undefined,
          }}
        >
          Não
        </button>
      </div>
    );
  }

  // --- Render ---
  return (
    <form onSubmit={handleSubmit(onSubmit)} className={styles.container}>
      <div className={styles.formGrid}>
        {/* Título */}
        <div className={`${styles.field} ${styles.full}`}>
          <label>Título *</label>
          <input
            type="text"
            {...register("titulo", { required: "Título é obrigatório" })}
          />
          {errors.titulo && (
            <div className={styles.error}>
              {(errors.titulo as any).message}
            </div>
          )}
        </div>

        {/* Descrição */}
        <div className={`${styles.field} ${styles.full}`}>
          <label>Descrição</label>
          <textarea {...register("descricao")} />
        </div>

        {/* Início Previsto */}
        <div className={styles.field}>
          <label>Início Previsto - Data</label>
          <input
            type="date"
            className={styles.control}
            {...register("date")}
            defaultValue={watch("date") || ""}
          />
          <div className={styles.hint}>
            Se preenchido, Fim Previsto será requerido.
          </div>
        </div>

        <div className={styles.field}>
          <label>Início Previsto - Hora</label>
          <input
            type="time"
            className={styles.control}
            {...register("time")}
            defaultValue={watch("time") || ""}
          />
        </div>

        {/* Fim Previsto */}
        <div className={styles.field}>
          <label>Fim Previsto - Data</label>
          <input
            type="date"
            className={styles.control}
            {...register("endDate")}
            defaultValue={watch("endDate") || ""}
          />
        </div>

        <div className={styles.field}>
          <label>Fim Previsto - Hora</label>
          <input
            type="time"
            className={styles.control}
            {...register("endTime")}
            defaultValue={watch("endTime") || ""}
          />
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
              <ToggleBoolean
                name="ajusteAutomatico"
                value={!!value}
                onChange={onChange}
              />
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

          {subtarefas.length > 0 && (
            <ul className={styles.subtarefaLista}>
              {subtarefas.map((s, i) => (
                <li key={i} className={styles.subtarefaItem}>
                  <span className={styles.subtarefaOrdem}>{s.ordem}.</span>
                  <span className={styles.subtarefaTitulo}>{s.titulo}</span>
                  <button
                    type="button"
                    className={styles.subtarefaRemover}
                    onClick={() => removerSubtarefa(i)}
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
            <button
              type="button"
              className={styles.btnSecondary}
              onClick={adicionarSubtarefa}
            >
              + Adicionar
            </button>
          </div>
          <div className={styles.hint}>
            Pressione Enter ou clique em "+ Adicionar".
          </div>
        </div>

        {/* Tags */}
        <div className={`${styles.field} ${styles.full}`}>
          <label>Tags</label>

          {/* Tags existentes para selecionar */}
          {loadingTags && (
            <div className={styles.hint}>Carregando tags...</div>
          )}
          {!loadingTags && tagsExistentes.length > 0 && (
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
                    <span
                      className={styles.tagDot}
                      style={{ background: tag.cor }}
                    />
                    {tag.nome}
                    {selecionada && (
                      <span className={styles.tagCheck}>✓</span>
                    )}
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
                  <span
                    className={styles.tagDotInline}
                    style={{ background: t.cor }}
                  />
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
            <button
              type="button"
              className={styles.btnSecondary}
              onClick={adicionarTagNova}
            >
              + Criar tag
            </button>
          </div>
          {tagErro && <div className={styles.error}>{tagErro}</div>}
          <div className={styles.hint}>
            Selecione tags existentes ou crie novas. As novas serão salvas ao criar a tarefa.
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
          <button
            type="button"
            className={styles.btnSecondary}
            onClick={() => onCancel?.()}
          >
            Cancelar
          </button>
          <button
            type="submit"
            className={styles.btnPrimary}
            disabled={isSubmitting || !validateStartEnd().valid}
          >
            {isSubmitting ? "Criando..." : "Criar tarefa"}
          </button>
        </div>
      </div>
    </form>
  );
}