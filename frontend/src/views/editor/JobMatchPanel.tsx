import { useEffect, useMemo, useState } from "react";
import { resumeToPlainText, type ResumeDto } from "@curriculo/shared";
import { CheckIcon, PlusIcon } from "@heroicons/react/16/solid";
import { matchJob } from "../../models/utils/job-match";
import { ScoreBar } from "./AtsPanel";
import { fieldLabelClass, inputClass, PanelShell } from "./PanelShell";

/** A descricao da vaga fica so neste navegador, por curriculo. */
export const jobDescriptionKey = (resumeId: string) => `curriculo_job_${resumeId}`;

export const readJobDescription = (resumeId: string): string => {
  try {
    return window.localStorage.getItem(jobDescriptionKey(resumeId)) ?? "";
  } catch {
    return "";
  }
};

interface JobMatchPanelProps {
  resume: ResumeDto;
  onAddSkill: (term: string) => void;
}

export const JobMatchPanel = ({ resume, onAddSkill }: JobMatchPanelProps) => {
  const [description, setDescription] = useState(() => readJobDescription(resume.id));

  useEffect(() => {
    try {
      if (description.trim()) {
        window.localStorage.setItem(jobDescriptionKey(resume.id), description);
      } else {
        window.localStorage.removeItem(jobDescriptionKey(resume.id));
      }
    } catch {
      // Sem localStorage (modo privado): a descricao so vale nesta tela.
    }
  }, [description, resume.id]);

  const resumeText = useMemo(() => resumeToPlainText(resume.content), [resume.content]);
  const result = useMemo(() => (description.trim() ? matchJob(description, resumeText) : null), [description, resumeText]);
  const present = result?.terms.filter((term) => term.found) ?? [];
  const missing = result?.terms.filter((term) => !term.found) ?? [];

  return (
    <PanelShell
      title="Comparar com vaga"
      description="Cole a descrição da vaga para ver quais termos dela aparecem no seu currículo. A análise é feita aqui no navegador."
    >
      <label className={fieldLabelClass}>
        Descrição da vaga
        <textarea
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          rows={8}
          placeholder="Cole aqui o texto completo da vaga: requisitos, atividades e diferenciais."
          className={inputClass}
        />
      </label>

      {result && result.terms.length === 0 ? (
        <p className="mt-4 text-sm text-ink/60">Não encontramos termos relevantes. Cole o texto completo da vaga.</p>
      ) : null}

      {result && result.terms.length > 0 ? (
        <div className="mt-5 space-y-5">
          <div className="rounded-2xl border border-ink/10 bg-surface p-4">
            <ScoreBar score={result.score} label="Compatibilidade com a vaga" />
            <p className="mt-2 text-xs text-ink/60">
              {present.length} de {result.terms.length} termos encontrados. Termos que se repetem na vaga ou parecem tecnologias pesam mais.
            </p>
          </div>

          {missing.length > 0 ? (
            <section aria-labelledby="missing-terms">
              <h3 id="missing-terms" className="text-xs font-semibold uppercase tracking-[0.08em] text-ink/50">
                Ausentes no currículo ({missing.length})
              </h3>
              <p className="mt-1 text-xs text-ink/60">
                Inclua só o que você domina de verdade. Melhor ainda: cite o termo numa experiência, com o contexto em que usou.
              </p>
              <ul className="mt-2 flex flex-wrap gap-1.5" data-testid="missing-terms">
                {missing.map((term) => (
                  <li key={term.key}>
                    <button
                      type="button"
                      onClick={() => onAddSkill(term.label)}
                      title="Adicionar às habilidades"
                      aria-label={`Adicionar ${term.label} às habilidades`}
                      className="inline-flex items-center gap-1 rounded-full border border-dashed border-ink/30 bg-surface px-2.5 py-1 text-xs font-semibold text-ink/80 transition hover:border-teal hover:text-accent"
                    >
                      <PlusIcon className="h-3 w-3" aria-hidden />
                      {term.label}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {present.length > 0 ? (
            <section aria-labelledby="present-terms">
              <h3 id="present-terms" className="text-xs font-semibold uppercase tracking-[0.08em] text-ink/50">
                Presentes ({present.length})
              </h3>
              <ul className="mt-2 flex flex-wrap gap-1.5" data-testid="present-terms">
                {present.map((term) => (
                  <li
                    key={term.key}
                    className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800"
                  >
                    <CheckIcon className="h-3 w-3" aria-hidden />
                    {term.label}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      ) : null}
    </PanelShell>
  );
};
