import { useMemo, useState } from "react";
import type { AiImportResultDto, ResumeDto } from "@curriculo/shared";
import clsx from "clsx";
import { templateOptions } from "../../models/utils/resume-editor";
import {
  applyImport,
  countSelected,
  defaultSelection,
  diffImport,
  headerFieldLabels,
  type ImportSelection
} from "../../models/utils/import-merge";

interface ImportReviewProps {
  current: ResumeDto;
  incoming: AiImportResultDto;
  onApply: (next: ResumeDto, appliedParts: number) => void;
  onCancel: () => void;
}

const statusBadge = {
  new: { label: "Nova", className: "bg-emerald-50 text-emerald-800" },
  changed: { label: "Alterada", className: "bg-amber-50 text-amber-800" },
  same: { label: "Sem mudanças", className: "bg-black/5 text-ink/60" }
} as const;

const Check = ({ checked, onChange, disabled, label }: { checked: boolean; onChange: (value: boolean) => void; disabled?: boolean; label: string }) => (
  <input
    type="checkbox"
    aria-label={label}
    checked={checked}
    disabled={disabled}
    onChange={(event) => onChange(event.target.checked)}
    className="mt-0.5 h-4 w-4 shrink-0 accent-teal"
  />
);

/** Revisao da importacao: o usuario escolhe parte a parte o que entra no curriculo. */
export const ImportReview = ({ current, incoming, onApply, onCancel }: ImportReviewProps) => {
  const diff = useMemo(() => diffImport(current, incoming), [current, incoming]);
  const [selection, setSelection] = useState<ImportSelection>(() => defaultSelection(diff));
  const selected = countSelected(diff, selection);
  const templateLabel = templateOptions.find((option) => option.id === incoming.templateId)?.label ?? incoming.templateId;

  const toggleSection = (id: string, checked: boolean) =>
    setSelection((value) => {
      const sections = new Set(value.sections);
      if (checked) {
        sections.add(id);
      } else {
        sections.delete(id);
      }
      return { ...value, sections };
    });

  return (
    <div className="space-y-4" data-testid="import-review">
      <p className="text-sm text-ink/70">
        Confira o que a importação encontrou. Só as partes marcadas serão aplicadas, e dá para desfazer depois.
      </p>

      <section className="rounded-xl border border-black/10 bg-white p-3">
        <label className="flex items-start gap-2">
          <Check
            label="Aplicar cabeçalho"
            checked={selection.header}
            disabled={!diff.header.length}
            onChange={(header) => setSelection((value) => ({ ...value, header }))}
          />
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-ink">Cabeçalho</span>
            {diff.header.length ? (
              <ul className="mt-1 space-y-0.5 text-xs">
                {diff.header.map((change) => (
                  <li key={change.field} className="break-words">
                    <span className="text-ink/55">{headerFieldLabels[change.field]}: </span>
                    {change.before ? <del className="text-red-700/80">{change.before}</del> : null}
                    {change.before ? " → " : null}
                    <ins className="text-emerald-800 no-underline">{change.after}</ins>
                  </li>
                ))}
              </ul>
            ) : (
              <span className="block text-xs text-ink/55">Sem mudanças.</span>
            )}
          </span>
        </label>
      </section>

      <ul className="space-y-2" aria-label="Seções encontradas">
        {diff.sections.map((change) => {
          const badge = statusBadge[change.status];
          return (
            <li key={change.incoming.id} className="rounded-xl border border-black/10 bg-white p-3">
              <label className="flex items-start gap-2">
                <Check
                  label={`Aplicar seção ${change.incoming.title}`}
                  checked={selection.sections.has(change.incoming.id)}
                  disabled={change.status === "same"}
                  onChange={(checked) => toggleSection(change.incoming.id, checked)}
                />
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-ink">{change.incoming.title}</span>
                    <span className={clsx("rounded-full px-1.5 py-0.5 text-[10px] font-semibold", badge.className)}>{badge.label}</span>
                    <span className="text-xs text-ink/50">
                      {change.incoming.items.length} {change.incoming.items.length === 1 ? "item" : "itens"}
                    </span>
                  </span>
                  {change.status === "changed" && change.current ? (
                    <span className="mt-0.5 block text-xs text-ink/55">Substitui os itens de “{change.current.title}”.</span>
                  ) : null}
                  {change.added.length || change.removed.length ? (
                    <ul className="mt-1 space-y-0.5 text-xs">
                      {change.added.map((label) => (
                        <li key={`+${label}`} className="break-words text-emerald-800">
                          + {label}
                        </li>
                      ))}
                      {change.removed.map((label) => (
                        <li key={`-${label}`} className="break-words text-red-700/80 line-through">
                          − {label}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </span>
              </label>
            </li>
          );
        })}
      </ul>

      {diff.untouched.length ? (
        <p className="text-xs text-ink/55">
          Mantidas como estão (não vieram no arquivo): {diff.untouched.map((section) => section.title).join(", ")}.
        </p>
      ) : null}

      {diff.designChanged ? (
        <label className="flex items-start gap-2 rounded-xl border border-black/10 bg-white p-3">
          <Check label="Aplicar visual" checked={selection.design} onChange={(design) => setSelection((value) => ({ ...value, design }))} />
          <span>
            <span className="block text-sm font-semibold text-ink">Visual do arquivo</span>
            <span className="block text-xs text-ink/55">
              Template {templateLabel}, cores e tipografia parecidas com o original. Papel, margens e escala não mudam.
            </span>
          </span>
        </label>
      ) : null}

      <div className="flex gap-2">
        <button
          type="button"
          disabled={selected === 0}
          onClick={() => onApply(applyImport(current, diff, incoming, selection), selected)}
          className="flex-1 rounded-lg bg-teal px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal/90 disabled:opacity-50"
        >
          {selected === 0 ? "Nada selecionado" : `Aplicar ${selected} ${selected === 1 ? "parte" : "partes"}`}
        </button>
        <button type="button" onClick={onCancel} className="rounded-lg border border-black/15 px-4 py-2.5 text-sm font-semibold text-ink">
          Descartar
        </button>
      </div>
    </div>
  );
};
