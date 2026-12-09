import { Menu, MenuButton, MenuItem, MenuItems } from "@headlessui/react";
import { ThemeMenu } from "../layout/ThemeMenu";
import {
  ArrowDownTrayIcon,
  ChevronDownIcon,
  DocumentTextIcon,
  CodeBracketIcon,
  ShareIcon,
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
  onExport: (format: "pdf" | "docx" | "json") => void;
  onShare: () => void;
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
        <CheckCircleIcon className="h-4 w-4 text-accent" />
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
  onExport,
  onShare
}: EditorTopBarProps) => (
  <header className="flex h-14 shrink-0 items-center gap-2 border-b border-ink/10 bg-surface px-3 sm:px-4">
    <Link to="/app" aria-label="Voltar para meus currículos" title="Meus currículos" className={iconButtonClass}>
      <ArrowLeftIcon className="h-5 w-5" />
    </Link>

    <input
      value={title}
      onChange={(event) => onTitleChange(event.target.value)}
      aria-label="Título do currículo"
      className="min-w-0 max-w-md flex-1 truncate rounded-lg px-2 py-1 font-heading text-base font-bold text-ink hover:bg-ink/5 focus:bg-surface focus:outline-none focus:ring-2 focus:ring-teal/20"
    />

    <SaveIndicator status={saveStatus} lastSavedAt={lastSavedAt} onRetry={onRetrySave} />

    <div className="ml-auto flex items-center gap-1">
      <button type="button" onClick={onUndo} disabled={!canUndo} aria-label="Desfazer" title="Desfazer (⌘/Ctrl Z)" className={iconButtonClass}>
        <ArrowUturnLeftIcon className="h-5 w-5" />
      </button>
      <button type="button" onClick={onRedo} disabled={!canRedo} aria-label="Refazer" title="Refazer (⌘/Ctrl ⇧ Z)" className={iconButtonClass}>
        <ArrowUturnRightIcon className="h-5 w-5" />
      </button>
      <ThemeMenu className="hidden sm:block" />

      <button
        type="button"
        onClick={onShare}
        className="ml-2 flex items-center gap-1.5 rounded-lg border border-ink/15 px-3 py-2 text-sm font-semibold text-ink transition hover:bg-ink/5"
      >
        <ShareIcon className="h-4 w-4" aria-hidden />
        <span className="hidden md:inline">Compartilhar</span>
      </button>

      <div className="flex">
        <button
          type="button"
          onClick={() => onExport("pdf")}
          disabled={exporting}
          className="flex items-center gap-1.5 rounded-l-lg bg-teal px-3 py-2 text-sm font-semibold text-white transition hover:bg-teal/90 disabled:opacity-60"
        >
          <ArrowDownTrayIcon className="h-4 w-4" />
          <span className="hidden sm:inline">{exporting ? "Gerando…" : "Exportar PDF"}</span>
        </button>
        <Menu>
          <MenuButton
            aria-label="Outros formatos"
            disabled={exporting}
            className="rounded-r-lg border-l border-white/30 bg-teal px-1.5 py-2 text-white transition hover:bg-teal/90 disabled:opacity-60"
          >
            <ChevronDownIcon className="h-4 w-4" />
          </MenuButton>
          <MenuItems
            anchor="bottom end"
            className="z-50 mt-1 w-60 rounded-xl border border-ink/10 bg-surface p-1 text-sm shadow-xl focus:outline-none"
          >
            <MenuItem>
              <button type="button" onClick={() => onExport("docx")} className="flex w-full items-start gap-2 rounded-lg px-3 py-2 text-left data-[focus]:bg-teal/10">
                <DocumentTextIcon className="mt-0.5 h-4 w-4 shrink-0 text-ink/60" aria-hidden />
                <span>
                  <span className="block font-semibold text-ink">Word (.docx)</span>
                  <span className="block text-xs text-ink/55">Uma coluna, editável e amigável a ATS</span>
                </span>
              </button>
            </MenuItem>
            <MenuItem>
              <button type="button" onClick={() => onExport("json")} className="flex w-full items-start gap-2 rounded-lg px-3 py-2 text-left data-[focus]:bg-teal/10">
                <CodeBracketIcon className="mt-0.5 h-4 w-4 shrink-0 text-ink/60" aria-hidden />
                <span>
                  <span className="block font-semibold text-ink">JSON (backup)</span>
                  <span className="block text-xs text-ink/55">Para guardar ou importar em outra conta</span>
                </span>
              </button>
            </MenuItem>
          </MenuItems>
        </Menu>
      </div>
    </div>
  </header>
);
