import { useCallback, useEffect, useRef, useState } from "react";

export type SaveStatus = "saved" | "dirty" | "saving" | "error";

interface UseAutosaveOptions<T> {
  /** Valor atual a persistir (null enquanto nao carregou). */
  value: T | null;
  persist: (value: T) => Promise<void>;
  /** Espera sem mudancas antes de salvar. */
  delayMs?: number;
}

/**
 * Salva `value` automaticamente depois de uma pausa nas edicoes.
 * Compara por JSON com o ultimo valor confirmado pelo servidor, entao desfazer ate o estado salvo
 * volta para "salvo" sem nova requisicao. Nunca sobrescreve o que o usuario digitou durante o save.
 */
export const useAutosave = <T>({ value, persist, delayMs = 1500 }: UseAutosaveOptions<T>) => {
  const [savedJson, setSavedJson] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);

  const json = value === null ? null : JSON.stringify(value);
  const dirty = json !== null && savedJson !== null && json !== savedJson;

  const latest = useRef({ value, json, dirty, persist });
  latest.current = { value, json, dirty, persist };
  const inFlight = useRef<Promise<void> | null>(null);

  /** Marca um valor como ja persistido (carga inicial ou resposta de restaurar/importar). */
  const markSaved = useCallback((saved: T) => {
    setSavedJson(JSON.stringify(saved));
    setError(null);
  }, []);

  const flush = useCallback(async (): Promise<void> => {
    if (inFlight.current) {
      await inFlight.current;
    }

    const { value: current, json: currentJson, dirty: isDirty } = latest.current;
    if (!isDirty || current === null || currentJson === null) {
      return;
    }

    setSaving(true);
    const request = latest.current
      .persist(current)
      .then(() => {
        setSavedJson(currentJson);
        setLastSavedAt(new Date());
        setError(null);
      })
      .catch((reason: unknown) => {
        setError(reason instanceof Error ? reason.message : "Falha ao salvar");
        throw reason;
      })
      .finally(() => {
        inFlight.current = null;
        setSaving(false);
      });

    inFlight.current = request;
    await request;
  }, []);

  useEffect(() => {
    if (!dirty || error) {
      return;
    }

    const timer = window.setTimeout(() => {
      void flush().catch(() => undefined);
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [json, dirty, error, delayMs, flush]);

  // Depois de um erro, a proxima edicao tenta de novo.
  useEffect(() => {
    setError(null);
  }, [json]);

  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!latest.current.dirty) {
        return;
      }

      void flush().catch(() => undefined);
      event.preventDefault();
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      // Saindo do editor pela navegacao interna: salva o que faltou.
      if (latest.current.dirty) {
        void flush().catch(() => undefined);
      }
    };
  }, [flush]);

  const status: SaveStatus = saving ? "saving" : error ? "error" : dirty ? "dirty" : "saved";

  return { status, error, lastSavedAt, flush, markSaved };
};
