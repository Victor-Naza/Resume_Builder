import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ResumeDto } from "@curriculo/shared";
import {
  deleteResumeRequest,
  duplicateResumeRequest,
  listResumesRequest,
  updateResumeRequest
} from "../models/resumes";
import { useToast } from "../views/feedback/Toaster";
import { ResumeCard } from "../views/ResumeCard";

const errorMessage = (error: unknown, fallback: string): string =>
  error instanceof Error && error.message ? error.message : fallback;

export const DashboardPage = () => {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  // Exclusoes aguardando o fim do aviso com "Desfazer": somem da lista, mas ainda existem no servidor.
  const [pendingDeleteIds, setPendingDeleteIds] = useState<Set<string>>(() => new Set());

  const resumesQuery = useQuery({
    queryKey: ["resumes"],
    queryFn: listResumesRequest
  });

  const duplicateMutation = useMutation({
    mutationFn: duplicateResumeRequest,
    onSuccess: (copy) => {
      void queryClient.invalidateQueries({ queryKey: ["resumes"] });
      showToast({ message: `Cópia criada: “${copy.title}”.` });
    },
    onError: (error) => showToast({ tone: "error", message: errorMessage(error, "Não foi possível duplicar.") })
  });

  const renameMutation = useMutation({
    mutationFn: ({ id, title }: { id: string; title: string }) => updateResumeRequest(id, { title }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["resumes"] });
    },
    onError: (error) => showToast({ tone: "error", message: errorMessage(error, "Não foi possível renomear.") })
  });

  const setPending = (id: string, pending: boolean) =>
    setPendingDeleteIds((current) => {
      const next = new Set(current);
      if (pending) {
        next.add(id);
      } else {
        next.delete(id);
      }
      return next;
    });

  const handleDelete = (resume: ResumeDto) => {
    setPending(resume.id, true);

    showToast({
      message: `“${resume.title}” excluído.`,
      actionLabel: "Desfazer",
      onAction: () => setPending(resume.id, false),
      // Chamada direta (sem useMutation) para concluir mesmo se o usuario ja saiu desta pagina.
      onExpire: () => {
        deleteResumeRequest(resume.id)
          .then(() => queryClient.invalidateQueries({ queryKey: ["resumes"] }))
          .catch((error: unknown) =>
            showToast({ tone: "error", message: errorMessage(error, "Não foi possível excluir o currículo.") })
          )
          .finally(() => setPending(resume.id, false));
      }
    });
  };

  const resumes = resumesQuery.data?.filter((resume) => !pendingDeleteIds.has(resume.id)) ?? [];

  return (
    <section>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-3xl font-bold text-ink">Seus currículos</h1>
          <p className="text-sm text-ink/70">Gerencie versões e personalize para cada vaga.</p>
        </div>
        <Link
          to="/app/resumes/new"
          className="rounded-full bg-coral px-4 py-2 text-sm font-semibold text-white transition hover:bg-coral/90"
        >
          + Novo currículo
        </Link>
      </div>

      {resumesQuery.isLoading && <p className="text-sm text-ink/70">Carregando currículos...</p>}
      {resumesQuery.isError && (
        <p className="text-sm text-red-600">{errorMessage(resumesQuery.error, "Falha ao carregar currículos.")}</p>
      )}

      {!resumesQuery.isLoading && !resumesQuery.isError && resumes.length === 0 && (
        <div className="rounded-3xl border border-teal/20 bg-white p-6 text-center">
          <p className="text-ink/70">Você ainda não tem currículos. Crie o primeiro agora.</p>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {resumes.map((resume) => (
          <ResumeCard
            key={resume.id}
            resume={resume}
            onDuplicate={(id) => duplicateMutation.mutate(id)}
            onDelete={handleDelete}
            onRename={(id, title) => renameMutation.mutate({ id, title })}
          />
        ))}
      </div>
    </section>
  );
};
