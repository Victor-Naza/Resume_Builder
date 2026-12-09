import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowUturnLeftIcon, TrashIcon } from "@heroicons/react/20/solid";
import { TRASH_RETENTION_DAYS, type ResumeDto } from "@curriculo/shared";
import {
  deleteResumePermanentlyRequest,
  emptyTrashRequest,
  listTrashRequest,
  restoreResumeRequest
} from "../models/resumes";
import { formatFullDate, formatRelativeTime } from "../models/utils/relative-time";
import { ResumeThumbnail } from "../views/document/ResumeThumbnail";
import { ConfirmDialog } from "../views/feedback/ConfirmDialog";
import { useToast } from "../views/feedback/Toaster";

const DAY_MS = 24 * 60 * 60 * 1000;

const errorMessage = (error: unknown, fallback: string): string =>
  error instanceof Error && error.message ? error.message : fallback;

/** Dias ate o curriculo ser apagado de vez (no minimo 1, para nao mostrar "0 dias"). */
const daysLeft = (deletedAt: string) =>
  Math.max(1, Math.ceil((new Date(deletedAt).getTime() + TRASH_RETENTION_DAYS * DAY_MS - Date.now()) / DAY_MS));

type Confirmation = { kind: "one"; resume: ResumeDto } | { kind: "all" } | null;

export const TrashPage = () => {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [confirmation, setConfirmation] = useState<Confirmation>(null);

  const trashQuery = useQuery({ queryKey: ["resumes-trash"], queryFn: listTrashRequest });
  const trashed = trashQuery.data ?? [];

  const refreshLists = () => {
    void queryClient.invalidateQueries({ queryKey: ["resumes"] });
    void queryClient.invalidateQueries({ queryKey: ["resumes-trash"] });
  };

  const restoreMutation = useMutation({
    mutationFn: (resume: ResumeDto) => restoreResumeRequest(resume.id),
    onSuccess: (restored) => {
      refreshLists();
      showToast({ message: `“${restored.title}” voltou para os seus currículos.` });
    },
    onError: (error) => showToast({ tone: "error", message: errorMessage(error, "Não foi possível restaurar.") })
  });

  const deleteMutation = useMutation({
    mutationFn: (resume: ResumeDto) => deleteResumePermanentlyRequest(resume.id),
    onSuccess: (_, resume) => {
      setConfirmation(null);
      refreshLists();
      showToast({ message: `“${resume.title}” foi apagado de vez.` });
    },
    onError: (error) => showToast({ tone: "error", message: errorMessage(error, "Não foi possível apagar.") })
  });

  const emptyMutation = useMutation({
    mutationFn: emptyTrashRequest,
    onSuccess: () => {
      setConfirmation(null);
      refreshLists();
      showToast({ message: "Lixeira esvaziada." });
    },
    onError: (error) => showToast({ tone: "error", message: errorMessage(error, "Não foi possível esvaziar a lixeira.") })
  });

  return (
    <section>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold text-ink">Lixeira</h1>
          <p className="max-w-xl text-sm text-ink/60">
            Currículos excluídos ficam aqui por {TRASH_RETENTION_DAYS} dias e depois são apagados de vez. Enquanto estão
            na lixeira, os links públicos deles ficam fora do ar.
          </p>
        </div>
        {trashed.length > 0 ? (
          <button
            type="button"
            onClick={() => setConfirmation({ kind: "all" })}
            className="flex items-center gap-1.5 rounded-lg border border-ink/15 px-3 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-50"
          >
            <TrashIcon className="h-4 w-4" aria-hidden />
            Esvaziar lixeira
          </button>
        ) : null}
      </div>

      {trashQuery.isError ? (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {errorMessage(trashQuery.error, "Falha ao carregar a lixeira.")}
        </p>
      ) : null}

      {trashQuery.isLoading ? <p className="text-sm text-ink/60">Carregando…</p> : null}

      {!trashQuery.isLoading && !trashQuery.isError && trashed.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-ink/20 bg-surface px-6 py-12 text-center">
          <h2 className="font-heading text-lg font-bold text-ink">A lixeira está vazia</h2>
          <p className="mt-1 text-sm text-ink/60">
            O que você excluir aparece aqui. <Link to="/app" className="font-semibold text-accent">Voltar aos currículos</Link>
          </p>
        </div>
      ) : null}

      {trashed.length > 0 ? (
        <ul className="divide-y divide-ink/10 overflow-hidden rounded-2xl border border-ink/10 bg-surface">
          {trashed.map((resume) => {
            const deletedAt = resume.deletedAt ?? resume.updatedAt;
            const days = daysLeft(deletedAt);
            return (
              <li key={resume.id} data-testid="trash-item" className="flex flex-wrap items-center gap-4 px-4 py-3">
                <div className="w-12 shrink-0 overflow-hidden rounded ring-1 ring-ink/10">
                  <ResumeThumbnail resume={resume} lazy />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-ink">{resume.title}</p>
                  <p className="text-xs text-ink/55">
                    <time dateTime={deletedAt} title={formatFullDate(deletedAt)}>
                      Excluído {formatRelativeTime(deletedAt)}
                    </time>
                    {" · "}
                    {days === 1 ? "apagado de vez amanhã" : `apagado de vez em ${days} dias`}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => restoreMutation.mutate(resume)}
                    disabled={restoreMutation.isPending && restoreMutation.variables?.id === resume.id}
                    className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold text-accent transition hover:bg-ink/5 disabled:opacity-60"
                  >
                    <ArrowUturnLeftIcon className="h-4 w-4" aria-hidden />
                    Restaurar
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmation({ kind: "one", resume })}
                    className="rounded-lg px-3 py-1.5 text-sm font-semibold text-red-700 transition hover:bg-red-50"
                  >
                    Excluir para sempre
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}

      <ConfirmDialog
        open={confirmation !== null}
        onClose={() => setConfirmation(null)}
        destructive
        pending={deleteMutation.isPending || emptyMutation.isPending}
        title={confirmation?.kind === "all" ? "Esvaziar a lixeira?" : "Excluir para sempre?"}
        description={
          confirmation?.kind === "one" ? (
            <>
              “{confirmation.resume.title}”, as versões salvas e o link público dele serão apagados. Isso não pode ser
              desfeito.
            </>
          ) : (
            <>
              {trashed.length} {trashed.length === 1 ? "currículo será apagado" : "currículos serão apagados"} com as
              versões e os links públicos. Isso não pode ser desfeito.
            </>
          )
        }
        confirmLabel={confirmation?.kind === "all" ? "Esvaziar lixeira" : "Excluir para sempre"}
        onConfirm={() => {
          if (confirmation?.kind === "one") {
            deleteMutation.mutate(confirmation.resume);
          } else if (confirmation?.kind === "all") {
            emptyMutation.mutate();
          }
        }}
      />
    </section>
  );
};
