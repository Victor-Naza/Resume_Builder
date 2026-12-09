import {
  ArrowDownTrayIcon,
  ArrowLeftIcon,
  ArrowUturnLeftIcon,
  ArrowUturnRightIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon
} from "@heroicons/react/20/solid";
import clsx from "clsx";
import { Link } from "react-router-dom";
import type { SaveStatus } from "../../models/utils/use-autosave";
import { iconButtonClass } from "./PanelShell";

interface EditorTopBarProps {
  title: string;
  onTitleChange: (title: string) => void;
  saveStatus: SaveStatus;
  lastSavedAt: Date | null;
  onRetrySave: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  exporting: boolean;
  onExport: () => void;
}

const SaveIndicator = ({
  status,
  lastSavedAt,
  onRetry
}: {
  status: SaveStatus;
  lastSavedAt: Date | null;
  onRetry: () => void;
}) => {
  if (status === "error") {
    return (
      <button
        type="button"
        onClick={onRetry}
        className="flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
      >
        <ExclamationTriangleIcon className="h-4 w-4" />
        Erro ao salvar · Tentar de novo
      </button>
    );
  }

  const label = status === "saving" ? "Salvando…" : status === "dirty" ? "Alterações não salvas" : "Salvo";
  const title = lastSavedAt ? `Último salvamento: ${lastSavedAt.toLocaleTimeString("pt-BR")}` : undefined;

  return (
    <span role="status" title={title} className="flex items-center gap-1.5 px-2 text-xs text-ink/55">
      {status === "saved" ? (
        <CheckCircleIcon className="h-4 w-4 text-teal" />
      ) : (
        <span className={clsx("h-2 w-2 rounded-full", status === "saving" ? "animate-pulse bg-teal" : "bg-amber-500")} />
      )}
      <span className="hidden sm:inline">{label}</span>
    </span>
  );
};

export const EditorTopBar = ({
  title,
  onTitleChange,
  saveStatus,
  lastSavedAt,
  onRetrySave,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  exporting,
  onExport
}: EditorTopBarProps) => (
  <header className="flex h-14 shrink-0 items-center gap-2 border-b border-black/10 bg-white px-3 sm:px-4">
    <Link to="/app" aria-label="Voltar para meus currículos" title="Meus currículos" className={iconButtonClass}>
      <ArrowLeftIcon className="h-5 w-5" />
    </Link>

    <input
      value={title}
      onChange={(event) => onTitleChange(event.target.value)}
      aria-label="Título do currículo"
      className="min-w-0 max-w-md flex-1 truncate rounded-lg px-2 py-1 font-heading text-base font-bold text-ink hover:bg-black/5 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal/20"
    />

    <SaveIndicator status={saveStatus} lastSavedAt={lastSavedAt} onRetry={onRetrySave} />

    <div className="ml-auto flex items-center gap-1">
      <button type="button" onClick={onUndo} disabled={!canUndo} aria-label="Desfazer" title="Desfazer (⌘/Ctrl Z)" className={iconButtonClass}>
        <ArrowUturnLeftIcon className="h-5 w-5" />
      </button>
      <button type="button" onClick={onRedo} disabled={!canRedo} aria-label="Refazer" title="Refazer (⌘/Ctrl ⇧ Z)" className={iconButtonClass}>
        <ArrowUturnRightIcon className="h-5 w-5" />
      </button>

      <button
        type="button"
        onClick={onExport}
        disabled={exporting}
        className="ml-2 flex items-center gap-1.5 rounded-lg bg-teal px-3 py-2 text-sm font-semibold text-white transition hover:bg-teal/90 disabled:opacity-60"
      >
        <ArrowDownTrayIcon className="h-4 w-4" />
        <span className="hidden sm:inline">{exporting ? "Gerando PDF…" : "Exportar PDF"}</span>
      </button>
    </div>
  </header>
);
