import { memo, useEffect, useRef, useState } from "react";
import type { ResumeDto, TemplateId } from "@curriculo/shared";
import { CheckBadgeIcon } from "@heroicons/react/16/solid";
import clsx from "clsx";
import { templateOptions } from "../../models/utils/resume-editor";
import { ResumeDocument } from "../document/ResumeDocument";
import { resolvePageSettings } from "../document/page-settings";

/** Primeira pagina do curriculo no template indicado, reduzida para caber na largura do cartao. */
const TemplateThumbnail = memo(({ resume, templateId }: { resume: ResumeDto; templateId: TemplateId }) => {
  const frameRef = useRef<HTMLDivElement | null>(null);
  const [frameWidth, setFrameWidth] = useState(0);
  const page = resolvePageSettings(resume.theme);

  useEffect(() => {
    const node = frameRef.current;
    if (!node) {
      return;
    }

    const observer = new ResizeObserver(([entry]) => setFrameWidth(entry.contentRect.width));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const zoom = frameWidth / page.width;

  return (
    <div
      ref={frameRef}
      aria-hidden
      className="pointer-events-none relative w-full overflow-hidden rounded-lg border border-black/10 bg-white"
      style={{ aspectRatio: `${page.width} / ${page.height}` }}
    >
      {frameWidth > 0 ? (
        <div className="absolute left-0 top-0 origin-top-left" style={{ transform: `scale(${zoom})` }}>
          <ResumeDocument resume={{ ...resume, templateId }} mode="thumbnail" />
        </div>
      ) : null}
    </div>
  );
});

TemplateThumbnail.displayName = "TemplateThumbnail";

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

export const TemplateSelector = ({ value, onChange, previewResume, compact }: TemplateSelectorProps) => {
  return (
    <div
      role="radiogroup"
      aria-label="Templates"
      className={clsx("grid gap-3", compact ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-3 xl:grid-cols-5")}
    >
      {templateOptions.map((template) => {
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
              active ? "border-teal bg-teal/10 shadow-glow" : "border-black/10 bg-white hover:border-teal/40"
            )}
          >
            <TemplateThumbnail resume={previewResume} templateId={template.id} />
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
  );
};
