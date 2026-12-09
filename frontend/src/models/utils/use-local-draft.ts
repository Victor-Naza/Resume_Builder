import { useEffect, useRef } from "react";
import type { UpdateResumeInput } from "@curriculo/shared";
import type { SaveStatus } from "./use-autosave";

/** Copia local do que ainda nao foi salvo no servidor (queda de rede, aba fechada no meio do save). */
export interface LocalDraft {
  payload: UpdateResumeInput;
  /** updatedAt do servidor quando a copia foi feita: se mudou, o curriculo foi editado em outro lugar. */
  baseUpdatedAt: string;
  savedAt: string;
}

const storageKey = (resumeId: string) => `curriculo:draft:${resumeId}`;

export const readLocalDraft = (resumeId: string): LocalDraft | null => {
  try {
    const raw = window.localStorage.getItem(storageKey(resumeId));
    const parsed = raw ? (JSON.parse(raw) as LocalDraft) : null;
    return parsed?.payload && parsed.savedAt ? parsed : null;
  } catch {
    return null;
  }
};

export const clearLocalDraft = (resumeId: string) => {
  try {
    window.localStorage.removeItem(storageKey(resumeId));
  } catch {
    // Sem localStorage: nada a limpar.
  }
};

const writeLocalDraft = (resumeId: string, draft: LocalDraft) => {
  try {
    window.localStorage.setItem(storageKey(resumeId), JSON.stringify(draft));
  } catch {
    // Cota cheia ou armazenamento bloqueado: segue so com o autosave.
  }
};

interface UseLocalDraftBackupOptions {
  resumeId: string | undefined;
  payload: UpdateResumeInput | null;
  status: SaveStatus;
  baseUpdatedAt: string | undefined;
  /** Enquanto o usuario decide se recupera uma copia antiga, nao sobrescreve nem apaga. */
  paused: boolean;
}

/** Mantem no navegador uma copia do rascunho enquanto houver algo nao salvo; apaga quando salva. */
export const useLocalDraftBackup = ({ resumeId, payload, status, baseUpdatedAt, paused }: UseLocalDraftBackupOptions) => {
  const latest = useRef({ resumeId, payload, status, baseUpdatedAt, paused });
  latest.current = { resumeId, payload, status, baseUpdatedAt, paused };

  useEffect(() => {
    if (!resumeId || !payload || !baseUpdatedAt || paused) {
      return;
    }

    if (status === "saved") {
      clearLocalDraft(resumeId);
      return;
    }

    const timer = window.setTimeout(
      () => writeLocalDraft(resumeId, { payload, baseUpdatedAt, savedAt: new Date().toISOString() }),
      300
    );
    return () => window.clearTimeout(timer);
  }, [resumeId, payload, status, baseUpdatedAt, paused]);

  // Fechando a aba antes do intervalo acima: grava na hora.
  useEffect(() => {
    const handlePageHide = () => {
      const current = latest.current;
      if (current.resumeId && current.payload && current.baseUpdatedAt && !current.paused && current.status !== "saved") {
        writeLocalDraft(current.resumeId, {
          payload: current.payload,
          baseUpdatedAt: current.baseUpdatedAt,
          savedAt: new Date().toISOString()
        });
      }
    };

    window.addEventListener("pagehide", handlePageHide);
    return () => window.removeEventListener("pagehide", handlePageHide);
  }, []);
};
