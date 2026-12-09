import { useCallback, useRef, useState } from "react";

const HISTORY_LIMIT = 100;
/** Mudancas de digitacao com menos que este intervalo entre si viram um unico passo de desfazer. */
const TYPING_PAUSE_MS = 1000;
/** Mesmo digitando sem parar, abre um novo passo depois deste tempo. */
const TYPING_BURST_MAX_MS = 4000;

interface History<T> {
  past: T[];
  present: T;
  future: T[];
}

/**
 * "typing": agrupa mudancas seguidas (digitacao) em um passo.
 * "discrete": sempre cria um passo proprio (adicionar/remover secao, trocar template, restaurar...).
 */
export type ChangeKind = "typing" | "discrete";

export const useUndoable = <T>(initial: T) => {
  const [history, setHistory] = useState<History<T>>({ past: [], present: initial, future: [] });
  const lastChangeAt = useRef(0);
  const burstStartedAt = useRef(0);

  const set = useCallback((updater: T | ((current: T) => T), kind: ChangeKind = "typing") => {
    // Decide o agrupamento fora do updater: o React pode chama-lo duas vezes (StrictMode).
    const now = Date.now();
    const coalesce =
      kind === "typing" &&
      now - lastChangeAt.current < TYPING_PAUSE_MS &&
      now - burstStartedAt.current < TYPING_BURST_MAX_MS;

    if (!coalesce) {
      burstStartedAt.current = now;
    }
    lastChangeAt.current = kind === "typing" ? now : 0;

    setHistory((current) => {
      const next =
        typeof updater === "function" ? (updater as (value: T) => T)(current.present) : updater;

      if (Object.is(next, current.present)) {
        return current;
      }

      if (coalesce && current.past.length > 0) {
        return { past: current.past, present: next, future: [] };
      }

      return {
        past: [...current.past, current.present].slice(-HISTORY_LIMIT),
        present: next,
        future: []
      };
    });
  }, []);

  const undo = useCallback(() => {
    lastChangeAt.current = 0;
    setHistory((current) => {
      if (current.past.length === 0) {
        return current;
      }

      return {
        past: current.past.slice(0, -1),
        present: current.past[current.past.length - 1],
        future: [current.present, ...current.future]
      };
    });
  }, []);

  const redo = useCallback(() => {
    lastChangeAt.current = 0;
    setHistory((current) => {
      if (current.future.length === 0) {
        return current;
      }

      return {
        past: [...current.past, current.present],
        present: current.future[0],
        future: current.future.slice(1)
      };
    });
  }, []);

  /** Substitui o valor e zera o historico (ex.: carregou outro curriculo). */
  const reset = useCallback((value: T) => {
    lastChangeAt.current = 0;
    setHistory({ past: [], present: value, future: [] });
  }, []);

  return {
    value: history.present,
    set,
    undo,
    redo,
    reset,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0
  };
};
