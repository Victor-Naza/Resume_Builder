import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MagnifyingGlassIcon, PlusIcon, XMarkIcon } from "@heroicons/react/20/solid";
import type { ResumeDto } from "@curriculo/shared";
import {
  deleteResumeRequest,
  duplicateResumeRequest,
  listResumesRequest,
  restoreResumeRequest,
  updateResumeRequest
} from "../models/resumes";
import { useToast } from "../views/feedback/Toaster";
import { ResumeCard } from "../views/ResumeCard";

const errorMessage = (error: unknown, fallback: string): string =>
  error instanceof Error && error.message ? error.message : fallback;

type SortId = "updated" | "created" | "title";

const sortOptions: Array<{ id: SortId; label: string }> = [
  { id: "updated", label: "Editados recentemente" },
  { id: "created", label: "Criados recentemente" },
  { id: "title", label: "Nome (A–Z)" }
];

const comparators: Record<SortId, (a: ResumeDto, b: ResumeDto) => number> = {
  updated: (a, b) => b.updatedAt.localeCompare(a.updatedAt),
  created: (a, b) => b.createdAt.localeCompare(a.createdAt),
  title: (a, b) => a.title.localeCompare(b.title, "pt-BR", { sensitivity: "base", numeric: true })
};

/** Minusculas e sem acento: "Sao" acha "São". */
const normalize = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

const searchableText = (resume: ResumeDto) =>
  normalize([resume.title, resume.content.header.fullName, resume.content.header.role].join(" "));

const CardSkeleton = () => (
  <div className="overflow-hidden rounded-2xl border border-ink/10 bg-surface" aria-hidden>
    <div className="aspect-[4/3] animate-pulse bg-ink/5" />
    <div className="space-y-2 p-4">
      <div className="h-4 w-2/3 animate-pulse rounded bg-ink/10" />
      <div className="h-3 w-1/2 animate-pulse rounded bg-ink/5" />
    </div>
  </div>
);

export const DashboardPage = () => {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  // Busca e ordem ficam na URL: voltar do editor mantem a lista como estava.
  const [searchParams, setSearchParams] = useSearchParams();
  // O campo usa estado proprio (digitar rapido nao perde letras); a URL acompanha.
  const [search, setSearch] = useState(() => searchParams.get("q") ?? "");
  const sortParam = searchParams.get("sort");
  const sort: SortId = sortOptions.some((option) => option.id === sortParam) ? (sortParam as SortId) : "updated";
  // Some da lista na hora; se a API falhar, volta.
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(() => new Set());

  const updateParam = (key: string, value: string, fallback: string) =>
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (value && value !== fallback) {
          next.set(key, value);
        } else {
          next.delete(key);
        }
        return next;
      },
      { replace: true }
    );

  useEffect(() => {
    updateParam("q", search.trim() ? search : "", "");
  }, [search]);

  const resumesQuery = useQuery({
    queryKey: ["resumes"],
    queryFn: listResumesRequest
  });

  const refreshLists = () => {
    void queryClient.invalidateQueries({ queryKey: ["resumes"] });
    void queryClient.invalidateQueries({ queryKey: ["resumes-trash"] });
  };

  const duplicateMutation = useMutation({
    mutationFn: duplicateResumeRequest,
    onSuccess: (copy) => {
      refreshLists();
      showToast({ message: `Cópia criada: “${copy.title}”.` });
    },
    onError: (error) => showToast({ tone: "error", message: errorMessage(error, "Não foi possível duplicar.") })
  });

  const renameMutation = useMutation({
    mutationFn: ({ id, title }: { id: string; title: string }) => updateResumeRequest(id, { title }),
    onSuccess: refreshLists,
    onError: (error) => showToast({ tone: "error", message: errorMessage(error, "Não foi possível renomear.") })
  });

  const setHidden = (id: string, hidden: boolean) =>
    setHiddenIds((current) => {
      const next = new Set(current);
      if (hidden) {
        next.add(id);
      } else {
        next.delete(id);
      }
      return next;
    });

  const handleDelete = (resume: ResumeDto) => {
    setHidden(resume.id, true);

    deleteResumeRequest(resume.id)
      .then(async () => {
        // Espera a lista nova antes de mostrar o cartao de novo (evita piscar).
        await queryClient.invalidateQueries({ queryKey: ["resumes"] });
        void queryClient.invalidateQueries({ queryKey: ["resumes-trash"] });
        showToast({
          message: `“${resume.title}” foi para a lixeira.`,
          actionLabel: "Desfazer",
          onAction: () => {
            restoreResumeRequest(resume.id)
              .then(refreshLists)
              .catch((error: unknown) =>
                showToast({ tone: "error", message: errorMessage(error, "Não foi possível restaurar.") })
              );
          }
        });
      })
      .catch((error: unknown) =>
        showToast({ tone: "error", message: errorMessage(error, "Não foi possível mover para a lixeira.") })
      )
      .finally(() => setHidden(resume.id, false));
  };

  const allResumes = useMemo(
    () => (resumesQuery.data ?? []).filter((resume) => !hiddenIds.has(resume.id)),
    [hiddenIds, resumesQuery.data]
  );

  const visibleResumes = useMemo(() => {
    const terms = normalize(search).split(/\s+/).filter(Boolean);
    return allResumes
      .filter((resume) => {
        const text = searchableText(resume);
        return terms.every((term) => text.includes(term));
      })
      .sort(comparators[sort]);
  }, [allResumes, search, sort]);

  const hasResumes = allResumes.length > 0;

  return (
    <section>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold text-ink">Seus currículos</h1>
          <p className="text-sm text-ink/60">
            {hasResumes
              ? `${allResumes.length} ${allResumes.length === 1 ? "currículo" : "currículos"}. Faça uma versão para cada vaga.`
              : "Faça uma versão para cada vaga."}
          </p>
        </div>
        <Link
          to="/app/resumes/new"
          className="flex items-center gap-1.5 rounded-lg bg-teal px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-teal/90"
        >
          <PlusIcon className="h-4 w-4" aria-hidden />
          Novo currículo
        </Link>
      </div>

      {hasResumes ? (
        <div className="mb-5 flex flex-wrap items-center gap-2">
          <div className="relative min-w-0 flex-1 sm:max-w-sm">
            <MagnifyingGlassIcon
              className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40"
              aria-hidden
            />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar por título, nome ou cargo"
              aria-label="Buscar currículos"
              className="w-full rounded-lg border border-ink/15 bg-surface py-2 pl-8 pr-3 text-sm text-ink placeholder:text-ink/40 focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-ink/60">
            <span className="hidden sm:inline">Ordenar por</span>
            <select
              value={sort}
              onChange={(event) => updateParam("sort", event.target.value, "updated")}
              aria-label="Ordenar currículos"
              className="rounded-lg border border-ink/15 bg-surface px-2.5 py-2 text-sm text-ink focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
            >
              {sortOptions.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      ) : null}

      {resumesQuery.isError ? (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {errorMessage(resumesQuery.error, "Falha ao carregar currículos.")}
        </p>
      ) : null}

      {resumesQuery.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <CardSkeleton key={index} />
          ))}
        </div>
      ) : null}

      {!resumesQuery.isLoading && !resumesQuery.isError && !hasResumes ? (
        <div className="rounded-2xl border border-dashed border-ink/20 bg-surface px-6 py-12 text-center">
          <h2 className="font-heading text-lg font-bold text-ink">Nenhum currículo ainda</h2>
          <p className="mx-auto mt-1 max-w-sm text-sm text-ink/60">
            Importe um currículo antigo, cole o texto do LinkedIn ou comece do zero.
          </p>
          <Link
            to="/app/resumes/new"
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-teal px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-teal/90"
          >
            <PlusIcon className="h-4 w-4" aria-hidden />
            Criar o primeiro
          </Link>
        </div>
      ) : null}

      {hasResumes && visibleResumes.length === 0 ? (
        <div className="rounded-2xl border border-ink/10 bg-surface px-6 py-10 text-center">
          <p className="text-sm text-ink/70">Nenhum currículo encontrado para “{search}”.</p>
          <button
            type="button"
            onClick={() => setSearch("")}
            className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-accent"
          >
            <XMarkIcon className="h-4 w-4" aria-hidden />
            Limpar busca
          </button>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {visibleResumes.map((resume) => (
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
