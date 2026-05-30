"use client";

import React, { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import styles from "./SubtaskForm.module.scss";

type FormValues = {
  titulo: string;
  tarefaId: string;
  ordem: number;
};

type TarefaOption = {
  id: string;
  titulo: string;
};

export default function SubtaskForm({
  onCreated,
  onCancel,
}: {
  onCreated?: (created: any) => void;
  onCancel?: () => void;
}) {
  const [tarefas, setTarefas] = useState<TarefaOption[]>([]);
  const [loadingTarefas, setLoadingTarefas] = useState(true);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    defaultValues: {
      titulo: "",
      tarefaId: "",
      ordem: 1,
    },
  });

  useEffect(() => {
    async function fetchTarefas() {
      try {
        const res = await fetch("/api/tarefas?limit=1000");
        if (res.ok) {
          const json = await res.json();
          const data: TarefaOption[] = (json.data ?? (Array.isArray(json) ? json : []))
            .map((t: any) => ({ id: t.id, titulo: t.titulo }));
          setTarefas(data);
        }
      } catch (err) {
        console.error("Erro ao carregar tarefas:", err);
      } finally {
        setLoadingTarefas(false);
      }
    }

    fetchTarefas();
  }, []);

  const onSubmit = async (data: FormValues) => {
    try {
      const res = await fetch(`/api/subtarefas`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tarefaId: data.tarefaId,
          titulo: data.titulo,
          ordem: Number(data.ordem),
        }),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || `Erro ao criar subtarefa: ${res.status}`);
      }

      const created = await res.json();
      onCreated?.(created);
    } catch (err) {
      console.error(err);
      alert("Erro ao criar subtarefa. Veja console para detalhes.");
    }
  };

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
            <div className={styles.error}>{errors.titulo.message}</div>
          )}
        </div>

        {/* Tarefa pai */}
        <div className={`${styles.field} ${styles.full}`}>
          <label>Tarefa *</label>
          <select
            {...register("tarefaId", { required: "Selecione uma tarefa" })}
            disabled={loadingTarefas}
          >
            <option value="">
              {loadingTarefas ? "Carregando tarefas..." : "Selecione uma tarefa"}
            </option>
            {tarefas.map((t) => (
              <option key={t.id} value={t.id}>
                {t.titulo}
              </option>
            ))}
          </select>
          {errors.tarefaId && (
            <div className={styles.error}>{errors.tarefaId.message}</div>
          )}
        </div>

        {/* Ordem */}
        <div className={styles.field}>
          <label>Ordem</label>
          <input
            type="number"
            min={1}
            {...register("ordem", {
              required: "Ordem é obrigatória",
              min: { value: 1, message: "Ordem mínima é 1" },
            })}
          />
          {errors.ordem && (
            <div className={styles.error}>{errors.ordem.message}</div>
          )}
          <div className={styles.hint}>Posição desta subtarefa dentro da tarefa.</div>
        </div>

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
            disabled={isSubmitting || loadingTarefas}
          >
            {isSubmitting ? "Criando..." : "Criar subtarefa"}
          </button>
        </div>

      </div>
    </form>
  );
}