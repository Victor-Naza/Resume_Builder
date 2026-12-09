import { useState } from "react";
import type { ResumeVersionDto } from "@curriculo/shared";
import { inputClass, PanelShell } from "./PanelShell";

interface VersionsPanelProps {
  versions: ResumeVersionDto[];
  loading: boolean;
  creating: boolean;
  restoringVersionId: string | null;
  onCreate: (name: string) => void;
  onRestore: (version: ResumeVersionDto) => void;
}

export const VersionsPanel = ({ versions, loading, creating, restoringVersionId, onCreate, onRestore }: VersionsPanelProps) => {
  const [name, setName] = useState("");

  const handleCreate = (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim()) {
      return;
    }

    onCreate(name.trim());
    setName("");
  };

  return (
    <PanelShell
      title="Versões"
      description="Salve uma cópia do estado atual (ex.: uma versão por vaga). Restaurar pode ser desfeito."
    >
      <form onSubmit={handleCreate} className="flex gap-2">
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Ex.: Versão para vaga X"
          aria-label="Nome da versão"
          className={`${inputClass} mt-0 flex-1`}
        />
        <button
          type="submit"
          disabled={creating || name.trim().length < 2}
          className="whitespace-nowrap rounded-lg bg-teal px-4 py-2 text-sm font-semibold text-white transition hover:bg-teal/90 disabled:opacity-50"
        >
          {creating ? "Salvando…" : "Salvar versão"}
        </button>
      </form>

      <ul className="mt-5 divide-y divide-black/5 rounded-xl border border-black/10">
        {loading && <li className="p-4 text-sm text-ink/60">Carregando versões…</li>}
        {!loading && versions.length === 0 && <li className="p-4 text-sm text-ink/60">Nenhuma versão salva ainda.</li>}

        {versions.map((version) => (
          <li key={version.id} className="flex items-center justify-between gap-3 px-4 py-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-ink">{version.name}</p>
              <p className="text-xs text-ink/55">{new Date(version.createdAt).toLocaleString("pt-BR")}</p>
            </div>
            <button
              type="button"
              onClick={() => onRestore(version)}
              disabled={restoringVersionId !== null}
              className="shrink-0 rounded-lg border border-black/15 px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-teal hover:text-teal disabled:opacity-50"
            >
              {restoringVersionId === version.id ? "Restaurando…" : "Restaurar"}
            </button>
          </li>
        ))}
      </ul>
    </PanelShell>
  );
};
