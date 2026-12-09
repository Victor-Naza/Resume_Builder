import { useState } from "react";
import { Link } from "react-router-dom";
import type { ResumeDto } from "@curriculo/shared";

interface ResumeCardProps {
  resume: ResumeDto;
  onDuplicate: (id: string) => void;
  onDelete: (resume: ResumeDto) => void;
  onRename: (id: string, title: string) => void;
}

const templateLabelMap: Record<ResumeDto["templateId"], string> = {
  minimal: "Minimalista",
  modern: "Moderno",
  professional: "Profissional",
  executive: "Executivo",
  creative: "Criativo"
};

export const ResumeCard = ({ resume, onDuplicate, onDelete, onRename }: ResumeCardProps) => {
  const [editingTitle, setEditingTitle] = useState<string | null>(null);

  const commitRename = () => {
    const next = editingTitle?.trim();
    setEditingTitle(null);

    // O backend exige pelo menos 2 caracteres.
    if (next && next.length >= 2 && next !== resume.title) {
      onRename(resume.id, next);
    }
  };

  return (
    <article className="group rounded-3xl border border-teal/20 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-glow">
      {editingTitle === null ? (
        <h3 className="font-heading text-lg font-bold text-ink">{resume.title}</h3>
      ) : (
        <input
          autoFocus
          value={editingTitle}
          aria-label="Novo nome do currículo"
          onChange={(event) => setEditingTitle(event.target.value)}
          onFocus={(event) => event.target.select()}
          onBlur={commitRename}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              commitRename();
            } else if (event.key === "Escape") {
              setEditingTitle(null);
            }
          }}
          className="-mx-2 w-[calc(100%+1rem)] rounded-lg border border-teal px-2 py-0.5 font-heading text-lg font-bold text-ink focus:outline-none focus:ring-2 focus:ring-teal/20"
        />
      )}
      <p className="mt-1 text-sm text-ink/70">Template: {templateLabelMap[resume.templateId]}</p>
      <p className="mt-1 text-xs text-ink/50">
        Atualizado em {new Date(resume.updatedAt).toLocaleString("pt-BR")}
      </p>

      <div className="mt-5 flex flex-wrap gap-2">
        <Link
          to={`/app/resumes/${resume.id}/edit`}
          className="rounded-full bg-teal px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-teal/90"
        >
          Editar
        </Link>
        <button
          type="button"
          onClick={() => setEditingTitle(resume.title)}
          className="rounded-full border border-ink/20 px-3 py-1.5 text-sm font-semibold text-ink transition hover:border-teal"
        >
          Renomear
        </button>
        <button
          type="button"
          onClick={() => onDuplicate(resume.id)}
          className="rounded-full border border-ink/20 px-3 py-1.5 text-sm font-semibold text-ink transition hover:border-teal"
        >
          Duplicar
        </button>
        <button
          type="button"
          onClick={() => onDelete(resume)}
          className="rounded-full border border-coral/40 px-3 py-1.5 text-sm font-semibold text-coral transition hover:bg-coral/10"
        >
          Excluir
        </button>
      </div>
    </article>
  );
};
