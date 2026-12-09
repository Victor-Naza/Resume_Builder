import { useMemo, useState } from "react";
import { resumeToPlainText, type ResumeDto } from "@curriculo/shared";
import { CheckCircleIcon, ExclamationTriangleIcon, InformationCircleIcon, XCircleIcon } from "@heroicons/react/20/solid";
import clsx from "clsx";
import { checkResume, type CheckAction, type CheckSeverity } from "../../models/utils/ats-check";
import { PanelShell } from "./PanelShell";

const severityStyle: Record<CheckSeverity, { icon: typeof XCircleIcon; className: string; label: string }> = {
  error: { icon: XCircleIcon, className: "text-red-600", label: "Problema" },
  warning: { icon: ExclamationTriangleIcon, className: "text-amber-500", label: "Aviso" },
  info: { icon: InformationCircleIcon, className: "text-sky-600", label: "Dica" }
};

export const scoreTone = (score: number) =>
  score >= 80 ? { bar: "bg-emerald-500", text: "text-emerald-700" } : score >= 55 ? { bar: "bg-amber-400", text: "text-amber-700" } : { bar: "bg-red-500", text: "text-red-700" };

export const ScoreBar = ({ score, label }: { score: number; label: string }) => {
  const tone = scoreTone(score);
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-sm font-semibold text-ink/70">{label}</span>
        <span className={clsx("font-heading text-3xl font-bold", tone.text)}>
          {score}
          <span className="text-base font-semibold text-ink/40">/100</span>
        </span>
      </div>
      <div
        className="mt-2 h-2 overflow-hidden rounded-full bg-black/10"
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={score}
      >
        <div className={clsx("h-full rounded-full transition-all", tone.bar)} style={{ width: `${score}%` }} />
      </div>
    </div>
  );
};

interface AtsPanelProps {
  resume: ResumeDto;
  onAction: (action: CheckAction) => void;
}

export const AtsPanel = ({ resume, onAction }: AtsPanelProps) => {
  const report = useMemo(() => checkResume(resume), [resume]);
  const plainText = useMemo(() => resumeToPlainText(resume.content), [resume.content]);
  const [copied, setCopied] = useState(false);
  const counts = (["error", "warning", "info"] as const).map((severity) => report.issues.filter((issue) => issue.severity === severity).length);

  const copy = async () => {
    await navigator.clipboard.writeText(plainText).catch(() => undefined);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <PanelShell title="Checagem ATS" description="Como sistemas de triagem e recrutadores leem o seu currículo. Cada ponto vem com uma correção.">
      <div className="rounded-2xl border border-black/10 bg-white p-4">
        <ScoreBar score={report.score} label="Legibilidade para ATS" />
        <p className="mt-2 text-xs text-ink/60">
          {counts[0]} {counts[0] === 1 ? "problema" : "problemas"} · {counts[1]} {counts[1] === 1 ? "aviso" : "avisos"} · {counts[2]}{" "}
          {counts[2] === 1 ? "dica" : "dicas"}
        </p>
      </div>

      {report.issues.length === 0 ? (
        <p className="mt-4 flex items-center gap-2 rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircleIcon className="h-5 w-5 shrink-0" aria-hidden />
          Nenhum ponto a corrigir. Seu currículo segue as boas práticas de ATS.
        </p>
      ) : (
        <ul className="mt-4 space-y-2" aria-label="Pontos a revisar">
          {report.issues.map((issue) => {
            const style = severityStyle[issue.severity];
            const Icon = style.icon;
            return (
              <li key={issue.id} className="flex items-start gap-3 rounded-xl border border-black/10 bg-white px-3 py-2.5">
                <Icon className={clsx("mt-0.5 h-4 w-4 shrink-0", style.className)} aria-label={style.label} />
                <p className="min-w-0 flex-1 text-sm text-ink/85">{issue.message}</p>
                <button
                  type="button"
                  onClick={() => onAction(issue.action)}
                  className="shrink-0 rounded-full border border-black/15 bg-white px-3 py-1 text-xs font-semibold text-ink transition hover:border-teal hover:text-teal"
                >
                  {issue.action.label}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <details className="group mt-6 rounded-2xl border border-black/10 bg-white">
        <summary className="cursor-pointer list-none px-4 py-3 text-sm font-semibold text-ink">
          Texto que o ATS lê
          <span className="ml-2 font-normal text-ink/50">(o currículo como texto puro)</span>
        </summary>
        <div className="border-t border-black/10 px-4 pb-4 pt-3">
          <p className="text-xs text-ink/60">
            Esta é a ordem lógica do conteúdo. Em templates de duas colunas, alguns ATS leem a coluna lateral antes.
          </p>
          <pre
            data-testid="ats-plain-text"
            className="mt-3 max-h-80 overflow-auto whitespace-pre-wrap rounded-lg bg-slate-50 p-3 font-mono text-xs leading-relaxed text-ink/80"
          >
            {plainText}
          </pre>
          <button
            type="button"
            onClick={() => void copy()}
            className="mt-2 rounded-full border border-black/15 bg-white px-3 py-1 text-xs font-semibold text-ink"
          >
            {copied ? "Copiado" : "Copiar texto"}
          </button>
        </div>
      </details>
    </PanelShell>
  );
};
