import { useState } from "react";
import type { ResumeDto, TemplateId } from "@curriculo/shared";
import { CheckBadgeIcon } from "@heroicons/react/16/solid";
import clsx from "clsx";
import { templateOptions } from "../../models/utils/resume-editor";
import { ResumeThumbnail } from "../document/ResumeThumbnail";

export const AtsBadge = () => (
  <span
    title="Uma coluna e leitura linear: o formato que os sistemas de triagem (ATS) leem com menos erros."
    className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20"
  >
    <CheckBadgeIcon className="h-3 w-3" aria-hidden />
    Amigável a ATS
  </span>
);

interface TemplateSelectorProps {
  value: TemplateId;
  onChange: (templateId: TemplateId) => void;
  /** Curriculo usado nas miniaturas (o do usuario no editor; um exemplo na criacao). */
  previewResume: ResumeDto;
  /** Duas colunas, para paineis estreitos. */
  compact?: boolean;
}

const atsCount = templateOptions.filter((template) => template.ats).length;

export const TemplateSelector = ({ value, onChange, previewResume, compact }: TemplateSelectorProps) => {
  const [atsOnly, setAtsOnly] = useState(false);
  const visible = atsOnly ? templateOptions.filter((template) => template.ats) : templateOptions;

  const filterButton = (active: boolean) =>
    clsx(
      "rounded-full px-3 py-1 text-xs font-semibold transition",
      active ? "bg-ink text-surface" : "text-ink/65 ring-1 ring-inset ring-ink/15 hover:bg-ink/5"
    );

  return (
    <div>
      <div role="group" aria-label="Filtrar templates" className="mb-3 flex flex-wrap items-center gap-2">
        <button type="button" aria-pressed={!atsOnly} onClick={() => setAtsOnly(false)} className={filterButton(!atsOnly)}>
          Todos ({templateOptions.length})
        </button>
        <button type="button" aria-pressed={atsOnly} onClick={() => setAtsOnly(true)} className={filterButton(atsOnly)}>
          Amigáveis a ATS ({atsCount})
        </button>
      </div>
      <div
        role="radiogroup"
        aria-label="Templates"
        className={clsx("grid gap-3", compact ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-3 xl:grid-cols-5")}
      >
        {visible.map((template) => {
          const active = value === template.id;

          return (
            <button
              type="button"
              role="radio"
              key={template.id}
              onClick={() => onChange(template.id)}
              aria-checked={active}
              aria-label={template.ats ? `${template.label} (amigável a ATS)` : template.label}
              className={clsx(
                "group flex min-w-0 flex-col gap-2 rounded-2xl border p-2 text-left transition",
                active ? "border-teal bg-teal/10 shadow-glow" : "border-ink/10 bg-surface hover:border-teal/40"
              )}
            >
              <ResumeThumbnail resume={previewResume} templateId={template.id} className="rounded-lg border border-ink/10" />
              <span className="block px-1 pb-1">
                <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
                  <span className="break-words font-heading text-sm font-bold text-ink">{template.label}</span>
                  {template.ats ? <AtsBadge /> : null}
                </span>
                {!compact ? (
                  <span className="mt-1 block break-words text-xs text-ink/65">{template.description}</span>
                ) : null}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
