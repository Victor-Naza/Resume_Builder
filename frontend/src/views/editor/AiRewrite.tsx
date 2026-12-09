import { useState } from "react";
import type { AiRewriteResultDto, RewriteGoal, RewriteKind } from "@curriculo/shared";
import { SparklesIcon } from "@heroicons/react/16/solid";
import { useMutation } from "@tanstack/react-query";
import clsx from "clsx";
import { rewriteRequest, useAiProviders } from "../../models/ai";
import { diffWords } from "../../models/utils/word-diff";
import { readJobDescription } from "./JobMatchPanel";

const goals: Array<{ id: RewriteGoal; label: string }> = [
  { id: "improve", label: "Melhorar" },
  { id: "shorten", label: "Resumir" },
  { id: "tailor", label: "Adaptar à vaga" }
];

interface AiRewriteProps {
  text: string;
  kind: RewriteKind;
  /** Ex.: "Cargo - Empresa", para a IA entender o trecho. */
  context?: string;
  resumeId: string;
  onAccept: (text: string) => void;
}

/**
 * A IA propoe e o usuario decide: a sugestao aparece como diff (removido/adicionado) com
 * Aceitar e Rejeitar. Nada muda no curriculo sem o clique em Aceitar.
 */
export const AiRewrite = ({ text, kind, context, resumeId, onAccept }: AiRewriteProps) => {
  const { configured } = useAiProviders();
  const [open, setOpen] = useState(false);
  const [goal, setGoal] = useState<RewriteGoal>("improve");
  const [suggestion, setSuggestion] = useState<(AiRewriteResultDto & { source: string }) | null>(null);
  const jobDescription = open ? readJobDescription(resumeId) : "";

  const mutation = useMutation({
    mutationFn: () =>
      rewriteRequest({
        text,
        kind,
        goal,
        context: context?.slice(0, 300) || undefined,
        jobDescription: goal === "tailor" ? jobDescription.slice(0, 8000) : undefined,
        llmProvider: configured[0]?.id
      }),
    onSuccess: (result) => setSuggestion({ ...result, source: text })
  });

  if (!configured.length) {
    return null;
  }

  const close = () => {
    setOpen(false);
    setSuggestion(null);
    mutation.reset();
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={!text.trim()}
        title={text.trim() ? undefined : "Escreva algo primeiro"}
        className="mt-1.5 inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold text-accent transition hover:bg-teal/10 disabled:opacity-40"
      >
        <SparklesIcon className="h-3.5 w-3.5" aria-hidden />
        Melhorar com IA
      </button>
    );
  }

  // Se o texto mudou depois da sugestao, o diff deixaria de fazer sentido.
  const stale = suggestion !== null && suggestion.source !== text;

  return (
    <div className="mt-2 rounded-xl border border-teal/25 bg-teal/[0.04] p-3" data-testid="ai-rewrite">
      <div className="flex flex-wrap items-center gap-1.5">
        {goals.map((option) => {
          const disabled = option.id === "tailor" && !jobDescription.trim();
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={goal === option.id}
              disabled={disabled}
              title={disabled ? "Cole a vaga em Verificar › Comparar com vaga" : undefined}
              onClick={() => setGoal(option.id)}
              className={clsx(
                "rounded-full border px-2.5 py-1 text-xs font-semibold transition disabled:opacity-40",
                goal === option.id ? "border-teal bg-teal text-white" : "border-ink/15 bg-surface text-ink/75"
              )}
            >
              {option.label}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => mutation.mutate()}
          disabled={mutation.isPending}
          className="ml-auto inline-flex items-center gap-1 rounded-full bg-ink px-3 py-1 text-xs font-semibold text-surface disabled:opacity-50"
        >
          <SparklesIcon className="h-3.5 w-3.5" aria-hidden />
          {mutation.isPending ? "Gerando…" : suggestion ? "Gerar outra" : "Gerar sugestão"}
        </button>
      </div>

      <p className="mt-2 text-[11px] text-ink/55">A IA reescreve só com o que já está no texto: não inventa números nem experiências.</p>

      {mutation.error ? (
        <p role="alert" className="mt-2 rounded-lg bg-red-50 px-2 py-1.5 text-xs text-red-700">
          {mutation.error instanceof Error ? mutation.error.message : "Não foi possível gerar a sugestão."}
        </p>
      ) : null}

      {suggestion && !stale ? (
        <div className="mt-3">
          <p className="whitespace-pre-wrap rounded-lg bg-surface p-2.5 text-sm leading-relaxed text-ink" data-testid="ai-diff">
            {diffWords(suggestion.source, suggestion.text).map((part, index) =>
              part.type === "same" ? (
                <span key={index}>{part.text}</span>
              ) : part.type === "add" ? (
                <ins key={index} className="rounded bg-emerald-100 text-emerald-900 no-underline">
                  {part.text}
                </ins>
              ) : (
                <del key={index} className="rounded bg-red-50 text-red-700/80">
                  {part.text}
                </del>
              )
            )}
          </p>
          {suggestion.warnings.map((warning) => (
            <p key={warning} className="mt-2 rounded-lg bg-amber-50 px-2 py-1.5 text-xs text-amber-900" role="note">
              {warning}
            </p>
          ))}
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={() => {
                onAccept(suggestion.text);
                close();
              }}
              className="rounded-lg bg-teal px-3 py-1.5 text-xs font-semibold text-white"
            >
              Aceitar
            </button>
            <button type="button" onClick={close} className="rounded-lg border border-ink/15 bg-surface px-3 py-1.5 text-xs font-semibold text-ink">
              Rejeitar
            </button>
          </div>
        </div>
      ) : null}

      {stale ? <p className="mt-2 text-xs text-ink/55">O texto mudou desde a sugestão. Gere outra.</p> : null}

      {!suggestion ? (
        <button type="button" onClick={close} className="mt-2 text-xs font-semibold text-ink/60">
          Cancelar
        </button>
      ) : null}
    </div>
  );
};
