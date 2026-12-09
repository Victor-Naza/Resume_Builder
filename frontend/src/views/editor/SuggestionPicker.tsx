import { useId, useMemo, useState } from "react";
import { CheckIcon, ChevronDownIcon, LightBulbIcon, MagnifyingGlassIcon, PlusIcon } from "@heroicons/react/20/solid";
import clsx from "clsx";
import { normalizeSuggestion, type SuggestionGroup } from "../../models/suggestions";

interface SuggestionPickerProps {
  groups: SuggestionGroup[];
  /** Texto do botao que abre a lista. */
  label?: string;
  /** Dica abaixo da busca. */
  hint?: string;
  /** chips: itens curtos (habilidades); list: frases. */
  variant?: "chips" | "list";
  /** Ja esta no curriculo: aparece marcado e nao adiciona de novo. */
  isUsed?: (text: string) => boolean;
  onPick: (text: string) => void;
}

/** Lista de sugestoes prontas com busca por texto e filtro por categoria. Um clique adiciona. */
export const SuggestionPicker = ({
  groups,
  label = "Sugestões prontas",
  hint,
  variant = "chips",
  isUsed,
  onPick
}: SuggestionPickerProps) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [groupId, setGroupId] = useState(groups[0]?.id ?? "");
  const panelId = useId();

  const searching = query.trim().length > 0;
  const items = useMemo(() => {
    if (!searching) {
      return groups.find((group) => group.id === groupId)?.items ?? [];
    }
    const terms = normalizeSuggestion(query).split(/\s+/).filter(Boolean);
    const seen = new Set<string>();
    return groups
      .flatMap((group) => group.items)
      .filter((item) => {
        const text = normalizeSuggestion(item);
        if (seen.has(text) || !terms.every((term) => text.includes(term))) {
          return false;
        }
        seen.add(text);
        return true;
      });
  }, [groupId, groups, query, searching]);

  return (
    <div className="mt-2">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        aria-controls={panelId}
        className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold text-accent transition hover:bg-teal/10"
      >
        <LightBulbIcon className="h-3.5 w-3.5" aria-hidden />
        {label}
        <ChevronDownIcon className={clsx("h-3.5 w-3.5 transition", !open && "-rotate-90")} aria-hidden />
      </button>

      {open ? (
        <div id={panelId} data-testid="suggestion-picker" className="mt-2 rounded-xl border border-ink/10 bg-subtle p-3">
          <div className="relative">
            <MagnifyingGlassIcon
              className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40"
              aria-hidden
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar sugestão"
              aria-label="Buscar sugestão"
              className="w-full rounded-lg border border-ink/15 bg-surface py-1.5 pl-8 pr-3 text-sm text-ink placeholder:text-ink/40 focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
            />
          </div>
          {hint ? <p className="mt-1.5 text-xs text-ink/55">{hint}</p> : null}

          {!searching && groups.length > 1 ? (
            <div role="tablist" aria-label="Categorias" className="mt-2.5 flex flex-wrap gap-1.5">
              {groups.map((group) => (
                <button
                  key={group.id}
                  type="button"
                  role="tab"
                  aria-selected={group.id === groupId}
                  onClick={() => setGroupId(group.id)}
                  className={clsx(
                    "rounded-full px-2.5 py-1 text-xs font-semibold transition",
                    group.id === groupId ? "bg-ink text-surface" : "bg-surface text-ink/70 ring-1 ring-inset ring-ink/15 hover:bg-ink/5"
                  )}
                >
                  {group.label}
                </button>
              ))}
            </div>
          ) : null}

          {items.length === 0 ? (
            <p className="mt-3 text-xs text-ink/55">Nenhuma sugestão para “{query}”.</p>
          ) : (
            <ul className={clsx("mt-3", variant === "chips" ? "flex flex-wrap gap-1.5" : "space-y-1.5")}>
              {items.map((item) => {
                const used = isUsed?.(item) ?? false;
                return (
                  <li key={item}>
                    <button
                      type="button"
                      onClick={() => onPick(item)}
                      disabled={used}
                      aria-label={used ? `${item} (já adicionado)` : `Adicionar: ${item}`}
                      className={clsx(
                        "flex items-start gap-1.5 text-left text-sm transition",
                        variant === "chips" ? "rounded-full px-2.5 py-1" : "w-full rounded-lg px-2.5 py-2",
                        used
                          ? "bg-teal/10 text-accent"
                          : "bg-surface text-ink ring-1 ring-inset ring-ink/10 hover:ring-teal/50"
                      )}
                    >
                      {used ? (
                        <CheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
                      ) : (
                        <PlusIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink/45" aria-hidden />
                      )}
                      <span>{item}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
};
