import { XMarkIcon } from "@heroicons/react/20/solid";
import clsx from "clsx";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

export interface ToastOptions {
  message: string;
  tone?: "default" | "error";
  /** Ex.: "Desfazer". */
  actionLabel?: string;
  onAction?: () => void;
  /** Chamado quando o toast some sem a acao ter sido usada (tempo esgotado ou fechado). */
  onExpire?: () => void;
  durationMs?: number;
}

interface ToastEntry extends ToastOptions {
  id: number;
}

interface ToastContextValue {
  showToast: (options: ToastOptions) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);
const MAX_VISIBLE = 3;

const ToastItem = ({ toast, onClose }: { toast: ToastEntry; onClose: (id: number, actionUsed: boolean) => void }) => {
  useEffect(() => {
    const timer = window.setTimeout(() => onClose(toast.id, false), toast.durationMs ?? 6000);
    return () => window.clearTimeout(timer);
  }, [onClose, toast.durationMs, toast.id]);

  return (
    <div
      role={toast.tone === "error" ? "alert" : "status"}
      className={clsx(
        "pointer-events-auto flex min-w-72 max-w-md items-center gap-3 rounded-xl px-4 py-3 text-sm shadow-xl",
        // Cores fixas (nao seguem o tema): o aviso fica escuro e legivel nos dois modos.
        toast.tone === "error" ? "bg-red-800 text-white" : "bg-slate-900 text-white ring-1 ring-white/10"
      )}
    >
      <p className="flex-1">{toast.message}</p>
      {toast.actionLabel && (
        <button
          type="button"
          onClick={() => {
            toast.onAction?.();
            onClose(toast.id, true);
          }}
          className="rounded-md px-2 py-1 font-semibold text-teal-300 hover:bg-white/10"
        >
          {toast.actionLabel}
        </button>
      )}
      <button
        type="button"
        aria-label="Fechar aviso"
        onClick={() => onClose(toast.id, false)}
        className="rounded-md p-1 text-white/70 hover:bg-white/10 hover:text-white"
      >
        <XMarkIcon className="h-4 w-4" />
      </button>
    </div>
  );
};

export const ToastProvider = ({ children }: { children: React.ReactNode }) => {
  const [toasts, setToasts] = useState<ToastEntry[]>([]);
  const nextId = useRef(1);
  const toastsRef = useRef<ToastEntry[]>([]);

  const close = useCallback((id: number, actionUsed: boolean) => {
    const toast = toastsRef.current.find((entry) => entry.id === id);
    if (!toast) {
      return;
    }

    // Atualiza a ref na hora para que um segundo fechamento (timer + clique) seja ignorado.
    toastsRef.current = toastsRef.current.filter((entry) => entry.id !== id);
    setToasts(toastsRef.current);

    if (!actionUsed) {
      toast.onExpire?.();
    }
  }, []);

  const showToast = useCallback((options: ToastOptions) => {
    const entry: ToastEntry = { ...options, id: nextId.current++ };

    const next = [...toastsRef.current, entry];
    const overflow = next.slice(0, Math.max(0, next.length - MAX_VISIBLE));
    toastsRef.current = next.slice(-MAX_VISIBLE);
    setToasts(toastsRef.current);
    // Os mais antigos saem como se tivessem expirado (confirmando acoes pendentes).
    overflow.forEach((old) => old.onExpire?.());
  }, []);

  const value = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex flex-col items-center gap-2 px-4">
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onClose={close} />
        ))}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = (): ToastContextValue => {
  const context = useContext(ToastContext);

  if (!context) {
    throw new Error("useToast deve ser usado dentro de ToastProvider");
  }

  return context;
};
