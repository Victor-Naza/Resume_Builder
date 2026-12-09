import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import clsx from "clsx";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: React.ReactNode;
  confirmLabel: string;
  /** Acao irreversivel: botao vermelho. */
  destructive?: boolean;
  pending?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export const ConfirmDialog = ({
  open,
  title,
  description,
  confirmLabel,
  destructive,
  pending,
  onConfirm,
  onClose
}: ConfirmDialogProps) => (
  <Dialog open={open} onClose={onClose} className="relative z-50">
    <div className="fixed inset-0 bg-black/40" aria-hidden />
    <div className="fixed inset-0 grid place-items-center p-4">
      <DialogPanel className="w-full max-w-sm rounded-2xl bg-surface p-5 shadow-2xl">
        <DialogTitle className="font-heading text-lg font-bold text-ink">{title}</DialogTitle>
        <div className="mt-2 text-sm text-ink/70">{description}</div>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-3 py-2 text-sm font-semibold text-ink/70 transition hover:bg-ink/5"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={pending}
            className={clsx(
              "rounded-lg px-3 py-2 text-sm font-semibold text-white transition disabled:opacity-60",
              destructive ? "bg-red-800 hover:bg-red-900" : "bg-teal hover:bg-teal/90"
            )}
          >
            {confirmLabel}
          </button>
        </div>
      </DialogPanel>
    </div>
  </Dialog>
);
