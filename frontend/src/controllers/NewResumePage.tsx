import { useState } from "react";
import {
  buildDefaultResumeContent,
  defaultTheme,
  type AiImportResultDto,
  type ResumeDto,
  type TemplateId
} from "@curriculo/shared";
import { ClipboardDocumentListIcon, DocumentArrowUpIcon, PencilSquareIcon } from "@heroicons/react/24/outline";
import { useMutation } from "@tanstack/react-query";
import clsx from "clsx";
import { useNavigate } from "react-router-dom";
import { createResumeRequest, updateResumeRequest } from "../models/resumes";
import { useImportAnalysis } from "../models/use-import-analysis";
import { TemplateSelector } from "../views/editor/TemplateSelector";
import { ImportSource } from "../views/import/ImportSource";

type Path = "scratch" | "file" | "text";

const paths: Array<{ id: Path; title: string; description: string; icon: typeof PencilSquareIcon }> = [
  { id: "file", title: "Importar arquivo", description: "Currículo antigo em PDF, DOCX, imagem ou backup .json.", icon: DocumentArrowUpIcon },
  { id: "text", title: "Colar texto ou LinkedIn", description: "Cole o texto do currículo ou do seu perfil.", icon: ClipboardDocumentListIcon },
  { id: "scratch", title: "Começar do zero", description: "Um modelo com exemplos para você preencher.", icon: PencilSquareIcon }
];

const toPreview = (data: { title: string; templateId: TemplateId; content: ResumeDto["content"]; theme: ResumeDto["theme"] }): ResumeDto => ({
  id: "preview",
  userId: "",
  createdAt: "",
  updatedAt: "",
  ...data
});

export const NewResumePage = () => {
  const navigate = useNavigate();
  // Nenhum caminho pre-escolhido: os tres aparecem lado a lado.
  const [path, setPath] = useState<Path | null>(null);
  const [title, setTitle] = useState("Meu currículo");
  const [templateId, setTemplateId] = useState<TemplateId>("minimal");
  const [imported, setImported] = useState<AiImportResultDto | null>(null);
  const analysis = useImportAnalysis();

  // Conteudo das miniaturas: o importado (depois da analise) ou o exemplo.
  const [sampleResume] = useState<ResumeDto>(() =>
    toPreview({ title: "Exemplo", templateId: "minimal", content: buildDefaultResumeContent(), theme: defaultTheme })
  );
  const previewResume = imported ? toPreview(imported) : sampleResume;

  const createMutation = useMutation({
    mutationFn: async () => {
      const resume = await createResumeRequest({ title: title.trim(), templateId });
      if (!imported) {
        return resume;
      }
      // O conteudo importado substitui o de exemplo; papel/margens/escala ficam nos padroes.
      return updateResumeRequest(resume.id, {
        content: imported.content,
        theme: { ...defaultTheme, ...imported.theme, pageFormat: "a4", pageMargin: "normal", contentScale: 1 }
      });
    },
    onSuccess: (resume) => navigate(`/app/resumes/${resume.id}/edit`)
  });

  const choosePath = (next: Path) => {
    setPath(next);
    setImported(null);
    analysis.reset();
  };

  const showDetails = path === "scratch" || imported !== null;
  const sectionCount = imported?.content.sections.length ?? 0;
  const itemCount = imported?.content.sections.reduce((sum, section) => sum + section.items.length, 0) ?? 0;

  return (
    <section className="space-y-6">
      <header>
        <h1 className="font-heading text-3xl font-bold text-ink">Novo currículo</h1>
        <p className="text-sm text-ink/70">Comece de onde for mais fácil. Tudo pode ser editado depois.</p>
      </header>

      <div role="radiogroup" aria-label="Como começar" className="grid gap-3 sm:grid-cols-3">
        {paths.map((option) => {
          const Icon = option.icon;
          const active = path === option.id;
          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => choosePath(option.id)}
              className={clsx(
                "flex items-start gap-3 rounded-2xl border p-4 text-left transition",
                active ? "border-teal bg-teal/10 shadow-glow" : "border-ink/10 bg-surface hover:border-teal/40"
              )}
            >
              <Icon className={clsx("h-6 w-6 shrink-0", active ? "text-accent" : "text-ink/50")} aria-hidden />
              <span>
                <span className="block font-heading font-bold text-ink">{option.title}</span>
                <span className="mt-0.5 block text-sm text-ink/65">{option.description}</span>
              </span>
            </button>
          );
        })}
      </div>

      {(path === "file" || path === "text") && !imported ? (
        <article className="max-w-2xl rounded-3xl border border-ink/10 bg-surface p-5">
          <ImportSource
            initialMode={path === "text" ? "text" : "file"}
            pending={analysis.isPending}
            submitLabel="Analisar e revisar"
            onSubmit={(input) =>
              analysis.mutate(input, {
                onSuccess: (result) => {
                  setImported(result);
                  setTitle(result.title || "Currículo importado");
                  setTemplateId(result.templateId);
                }
              })
            }
          />
          {analysis.error ? (
            <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {analysis.error instanceof Error ? analysis.error.message : "Não foi possível analisar."}
            </p>
          ) : null}
        </article>
      ) : null}

      {imported ? (
        <article className="rounded-3xl border border-emerald-600/20 bg-emerald-50/60 p-5" data-testid="import-summary">
          <h2 className="font-heading text-xl font-bold text-ink">Revise o que encontramos</h2>
          <p className="mt-1 text-sm text-ink/70">
            {imported.content.header.fullName || "Sem nome"} · {sectionCount} {sectionCount === 1 ? "seção" : "seções"} · {itemCount}{" "}
            {itemCount === 1 ? "item" : "itens"}. As miniaturas abaixo já usam esse conteúdo.
          </p>
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {imported.content.sections.map((section) => (
              <li key={section.id} className="rounded-full bg-surface px-2.5 py-1 text-xs font-semibold text-ink/80 ring-1 ring-ink/10">
                {section.title} ({section.items.length})
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => path && choosePath(path)} className="mt-3 text-sm font-semibold text-accent">
            Importar outro
          </button>
        </article>
      ) : null}

      {showDetails ? (
        <>
          <article className="rounded-3xl border border-ink/10 bg-surface p-5">
            <label className="block text-sm font-semibold text-ink/80">
              Título do currículo
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                className="mt-1 w-full rounded-xl border border-ink/10 px-3 py-2"
              />
            </label>
          </article>

          <article className="rounded-3xl border border-ink/10 bg-surface p-5">
            <h2 className="font-heading text-xl font-bold text-ink">Escolha de template</h2>
            <div className="mt-4">
              <TemplateSelector value={templateId} onChange={setTemplateId} previewResume={previewResume} />
            </div>
          </article>

          <button
            type="button"
            disabled={createMutation.isPending || !title.trim()}
            onClick={() => createMutation.mutate()}
            className="rounded-full bg-teal px-5 py-2.5 font-semibold text-white disabled:opacity-60"
          >
            {createMutation.isPending ? "Criando..." : imported ? "Criar com este conteúdo" : "Criar e abrir editor"}
          </button>
          {createMutation.error ? (
            <p role="alert" className="text-sm text-red-700">
              {createMutation.error instanceof Error ? createMutation.error.message : "Não foi possível criar o currículo."}
            </p>
          ) : null}
        </>
      ) : null}
    </section>
  );
};
