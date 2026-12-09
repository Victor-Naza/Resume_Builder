import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CONTENT_SCALE_MIN,
  type ResumeDto,
  type ResumeSection,
  type ResumeVersionDto,
  type SectionType,
  type UpdateResumeInput
} from "@curriculo/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import clsx from "clsx";
import { Link, useParams } from "react-router-dom";
import {
  createVersionRequest,
  downloadExportRequest,
  getResumeRequest,
  importTemplateRequest,
  listVersionsRequest,
  restoreVersionRequest,
  updateResumeRequest
} from "../models/resumes";
import type { EditorTarget } from "../models/utils/editor-target";
import { createSection } from "../models/utils/resume-editor";
import { useAutosave } from "../models/utils/use-autosave";
import { useUndoable, type ChangeKind } from "../models/utils/use-undoable";
import { EditorNav } from "../views/editor/EditorNav";
import { EditorTopBar } from "../views/editor/EditorTopBar";
import { HeaderEditor } from "../views/editor/HeaderEditor";
import { ImportPanel, type ImportRequest } from "../views/editor/ImportPanel";
import { PanelShell } from "../views/editor/PanelShell";
import { SectionPanel } from "../views/editor/SectionPanel";
import { TemplateSelector } from "../views/editor/TemplateSelector";
import { ThemePanel } from "../views/editor/ThemePanel";
import { VersionsPanel } from "../views/editor/VersionsPanel";
import { useToast } from "../views/feedback/Toaster";
import { ResumePreview } from "../views/ResumePreview";
import { ResumeDocument, type ResumeDocumentHandle } from "../views/document/ResumeDocument";

const downloadBlob = (blob: Blob, fileName: string) => {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(url);
};

const buildPayload = (resume: ResumeDto): UpdateResumeInput => ({
  title: resume.title,
  templateId: resume.templateId,
  content: resume.content,
  theme: resume.theme
});

const errorMessage = (error: unknown, fallback: string): string =>
  error instanceof Error && error.message ? error.message : fallback;

const targetKey = (target: EditorTarget): string => (target.kind === "section" ? `section:${target.id}` : target.kind);

export const EditResumePage = () => {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const {
    value: draft,
    set: setDraft,
    undo,
    redo,
    reset: resetDraft,
    canUndo,
    canRedo
  } = useUndoable<ResumeDto | null>(null);
  const [selected, setSelected] = useState<EditorTarget>({ kind: "header" });
  const [mobileView, setMobileView] = useState<"edit" | "preview">("edit");
  const [restoringVersionId, setRestoringVersionId] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const loadedId = useRef<string | null>(null);
  // Documento fora da tela usado pelo painel de aparencia para contar paginas e "ajustar a 1 pagina"
  // (o preview pode estar oculto no celular).
  const measureRef = useRef<ResumeDocumentHandle | null>(null);
  const [measuredPages, setMeasuredPages] = useState<number | undefined>(undefined);

  const resumeQuery = useQuery({
    queryKey: ["resume", id],
    queryFn: () => getResumeRequest(id!),
    enabled: Boolean(id)
  });

  const versionsQuery = useQuery({
    queryKey: ["versions", id],
    queryFn: () => listVersionsRequest(id!),
    enabled: Boolean(id)
  });

  const payload = useMemo(() => (draft ? buildPayload(draft) : null), [draft]);

  const persist = useCallback(
    async (value: UpdateResumeInput) => {
      const updated = await updateResumeRequest(id!, value);
      // Atualiza o cache sem tocar no rascunho: o usuario pode ter digitado durante o save.
      queryClient.setQueryData(["resume", id], updated);
      void queryClient.invalidateQueries({ queryKey: ["resumes"] });
    },
    [id, queryClient]
  );

  const autosave = useAutosave({ value: payload, persist });
  const { flush, markSaved } = autosave;
  const flushQuietly = useCallback(() => flush().catch(() => undefined), [flush]);

  // Carrega o curriculo uma unica vez por id; refetches depois disso nao sobrescrevem o rascunho.
  useEffect(() => {
    if (resumeQuery.data && loadedId.current !== id) {
      loadedId.current = id ?? null;
      resetDraft(resumeQuery.data);
      markSaved(buildPayload(resumeQuery.data));
    }
  }, [id, markSaved, resetDraft, resumeQuery.data]);

  const updateDraft = useCallback(
    (updater: (current: ResumeDto) => ResumeDto, kind: ChangeKind = "typing") =>
      setDraft((current) => (current ? updater(current) : current), kind),
    [setDraft]
  );

  /** Substitui o rascunho por uma versao vinda do servidor, com "Desfazer" no toast. */
  const applyServerResume = useCallback(
    (next: ResumeDto, message: string) => {
      const before = draft;
      setDraft(() => next, "discrete");
      markSaved(buildPayload(next));
      queryClient.setQueryData(["resume", id], next);
      void queryClient.invalidateQueries({ queryKey: ["resumes"] });

      showToast({
        message,
        actionLabel: before ? "Desfazer" : undefined,
        onAction: before ? () => setDraft(() => before, "discrete") : undefined
      });
    },
    [draft, id, markSaved, queryClient, setDraft, showToast]
  );

  const createVersionMutation = useMutation({
    mutationFn: async (name: string) => {
      // A versao e tirada do estado do servidor: salva o que estiver pendente antes.
      await flush();
      return createVersionRequest(id!, { name });
    },
    onSuccess: (version) => {
      void queryClient.invalidateQueries({ queryKey: ["versions", id] });
      showToast({ message: `Versão “${version.name}” salva.` });
    },
    onError: (error) => showToast({ tone: "error", message: errorMessage(error, "Não foi possível salvar a versão.") })
  });

  const restoreMutation = useMutation({
    mutationFn: async (version: ResumeVersionDto) => {
      await flushQuietly();
      return restoreVersionRequest(id!, version.id);
    },
    onMutate: (version) => setRestoringVersionId(version.id),
    onSuccess: (restored, version) => applyServerResume(restored, `Versão “${version.name}” restaurada.`),
    onError: (error) => showToast({ tone: "error", message: errorMessage(error, "Não foi possível restaurar a versão.") }),
    onSettled: () => setRestoringVersionId(null)
  });

  const importMutation = useMutation({
    mutationFn: async (request: ImportRequest) => {
      await flushQuietly();
      return importTemplateRequest(id!, request.file, {
        llmProvider: request.llmProvider,
        llmModel: request.llmModel
      });
    },
    onSuccess: (updated) => {
      applyServerResume(updated, "Modelo importado e aplicado.");
      setSelected({ kind: "header" });
    },
    onError: (error) => showToast({ tone: "error", message: errorMessage(error, "Erro ao importar modelo com IA.") })
  });

  const handleExport = async () => {
    if (!id) {
      return;
    }

    setExporting(true);
    try {
      // O PDF e gerado a partir do que esta salvo no servidor.
      await flush();
      const { blob, fileName } = await downloadExportRequest(id, "pdf");
      downloadBlob(blob, fileName);
    } catch (error) {
      showToast({ tone: "error", message: errorMessage(error, "Falha ao exportar o PDF.") });
    } finally {
      setExporting(false);
    }
  };

  // Atalhos: desfazer, refazer e salvar.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.altKey) {
        return;
      }

      const key = event.key.toLowerCase();
      if (key === "z") {
        event.preventDefault();
        if (event.shiftKey) {
          redo();
        } else {
          undo();
        }
      } else if (key === "y") {
        event.preventDefault();
        redo();
      } else if (key === "s") {
        event.preventDefault();
        void flushQuietly();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [flushQuietly, redo, undo]);

  const sections = draft?.content.sections ?? [];

  const setSections = useCallback(
    (updater: (current: ResumeSection[]) => ResumeSection[], kind: ChangeKind) =>
      updateDraft((current) => ({ ...current, content: { ...current.content, sections: updater(current.content.sections) } }), kind),
    [updateDraft]
  );

  const addSection = (type: SectionType) => {
    const section = createSection(type);
    setSections((current) => [...current, section], "discrete");
    setSelected({ kind: "section", id: section.id });
  };

  const removeSection = (sectionId: string) => {
    const index = sections.findIndex((section) => section.id === sectionId);
    const removed = sections[index];
    if (!removed) {
      return;
    }

    setSections((current) => current.filter((section) => section.id !== sectionId), "discrete");
    setSelected({ kind: "header" });
    showToast({
      message: `Seção “${removed.title || "Sem título"}” removida.`,
      actionLabel: "Desfazer",
      onAction: () => {
        setSections((current) => {
          if (current.some((section) => section.id === removed.id)) {
            return current;
          }

          const next = [...current];
          next.splice(Math.min(index, next.length), 0, removed);
          return next;
        }, "discrete");
        setSelected({ kind: "section", id: removed.id });
      }
    });
  };

  const moveSection = (sectionId: string, delta: -1 | 1) =>
    setSections((current) => {
      const from = current.findIndex((section) => section.id === sectionId);
      const to = from + delta;
      if (from < 0 || to < 0 || to >= current.length) {
        return current;
      }

      const next = [...current];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    }, "discrete");

  const selectTarget = useCallback((target: EditorTarget) => {
    setSelected(target);
    setMobileView("edit");
  }, []);

  if (!id) {
    return <p className="p-6 text-sm text-red-600">ID de currículo inválido.</p>;
  }

  if (resumeQuery.isError) {
    return (
      <div className="grid min-h-screen place-items-center p-6 text-center">
        <div>
          <p className="text-sm text-red-600">{errorMessage(resumeQuery.error, "Não foi possível carregar o currículo.")}</p>
          <Link to="/app" className="mt-3 inline-block text-sm font-semibold text-teal">
            Voltar para meus currículos
          </Link>
        </div>
      </div>
    );
  }

  if (!draft) {
    return (
      <div className="grid min-h-screen place-items-center">
        <p className="text-sm text-ink/70">Carregando currículo…</p>
      </div>
    );
  }

  /** Maior escala (em passos de 1%) com que o curriculo cabe em uma pagina. */
  const fitToOnePage = () => {
    const handle = measureRef.current;
    if (!handle || !draft) {
      return;
    }

    const pagesAt = (percent: number) => handle.measure(percent / 100)?.pageCount ?? Number.POSITIVE_INFINITY;
    let fits = Math.round(CONTENT_SCALE_MIN * 100);
    let overflows = Math.round((draft.theme.contentScale ?? 1) * 100);

    const pagesAtMin = pagesAt(fits);
    if (pagesAtMin > 1) {
      showToast({
        tone: "error",
        message: `Mesmo em ${fits}% o currículo ocupa ${pagesAtMin} páginas. Tente margens estreitas, espaçamento compacto ou enxugar o texto.`
      });
      return;
    }

    while (overflows - fits > 1) {
      const middle = Math.floor((fits + overflows) / 2);
      if (pagesAt(middle) === 1) {
        fits = middle;
      } else {
        overflows = middle;
      }
    }

    updateDraft((resume) => ({ ...resume, theme: { ...resume.theme, contentScale: fits / 100 } }), "discrete");
    showToast({ message: `Ajustado para 1 página (escala ${fits}%).` });
  };

  // Se a secao aberta deixou de existir (ex.: desfez a criacao), volta para o cabecalho.
  const current: EditorTarget =
    selected.kind === "section" && !sections.some((section) => section.id === selected.id) ? { kind: "header" } : selected;

  const renderPanel = () => {
    switch (current.kind) {
      case "header":
        return (
          <HeaderEditor
            header={draft.content.header}
            onChange={(header) => updateDraft((resume) => ({ ...resume, content: { ...resume.content, header } }))}
          />
        );
      case "section": {
        const index = sections.findIndex((section) => section.id === current.id);
        return (
          <SectionPanel
            section={sections[index]}
            index={index}
            total={sections.length}
            onChange={(next, kind = "typing") =>
              setSections((list) => list.map((section) => (section.id === next.id ? next : section)), kind)
            }
            onMove={(delta) => moveSection(current.id, delta)}
            onRemove={() => removeSection(current.id)}
          />
        );
      }
      case "template":
        return (
          <PanelShell title="Template" description="Miniaturas com o seu conteúdo. Nada é perdido ao trocar de template.">
            <TemplateSelector
              compact
              previewResume={draft}
              value={draft.templateId}
              onChange={(templateId) => updateDraft((resume) => ({ ...resume, templateId }), "discrete")}
            />
          </PanelShell>
        );
      case "appearance":
        return (
          <>
            <ThemePanel
              theme={draft.theme}
              onChange={(theme, kind) => updateDraft((resume) => ({ ...resume, theme }), kind)}
              pageCount={measuredPages}
              onFitOnePage={fitToOnePage}
            />
            <div aria-hidden className="pointer-events-none invisible fixed left-[-10000px] top-0">
              <ResumeDocument
                resume={draft}
                handleRef={measureRef}
                onLayout={(layout) => setMeasuredPages(layout.pageCount)}
              />
            </div>
          </>
        );
      case "import":
        return <ImportPanel pending={importMutation.isPending} onImport={(request) => importMutation.mutate(request)} />;
      case "versions":
        return (
          <VersionsPanel
            versions={versionsQuery.data ?? []}
            loading={versionsQuery.isLoading}
            creating={createVersionMutation.isPending}
            restoringVersionId={restoringVersionId}
            onCreate={(name) => createVersionMutation.mutate(name)}
            onRestore={(version) => restoreMutation.mutate(version)}
          />
        );
    }
  };

  const navProps = {
    sections,
    selected: current,
    onSelect: setSelected,
    onAddSection: addSection,
    onReorderSections: (next: ResumeSection[]) => setSections(() => next, "discrete")
  };

  return (
    <div className="flex h-screen flex-col bg-slate-50 font-body text-ink">
      <EditorTopBar
        title={draft.title}
        onTitleChange={(title) => updateDraft((resume) => ({ ...resume, title }))}
        saveStatus={autosave.status}
        lastSavedAt={autosave.lastSavedAt}
        onRetrySave={() => void flushQuietly()}
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={undo}
        onRedo={redo}
        exporting={exporting}
        onExport={() => void handleExport()}
      />

      <div className="flex shrink-0 justify-center border-b border-black/10 bg-white p-1.5 xl:hidden">
        <div role="tablist" aria-label="Modo de exibição" className="inline-flex rounded-lg bg-black/5 p-0.5">
          {(["edit", "preview"] as const).map((view) => (
            <button
              key={view}
              type="button"
              role="tab"
              aria-selected={mobileView === view}
              onClick={() => setMobileView(view)}
              className={clsx(
                "rounded-md px-4 py-1.5 text-sm font-semibold transition",
                mobileView === view ? "bg-white text-ink shadow-sm" : "text-ink/60"
              )}
            >
              {view === "edit" ? "Editar" : "Visualizar"}
            </button>
          ))}
        </div>
      </div>

      <div className="flex min-h-0 flex-1">
        <aside className="hidden w-56 shrink-0 overflow-y-auto border-r border-black/10 bg-white xl:block">
          <EditorNav variant="sidebar" {...navProps} />
        </aside>

        <main
          className={clsx(
            "min-w-0 flex-1 flex-col overflow-hidden bg-white xl:flex xl:w-[460px] xl:flex-none xl:border-r xl:border-black/10 2xl:w-[540px]",
            mobileView === "edit" ? "flex" : "hidden"
          )}
        >
          <div className="xl:hidden">
            <EditorNav variant="bar" {...navProps} />
          </div>
          {/* key: cada parte abre com o painel no topo e estado proprio. */}
          <div key={targetKey(current)} className="min-h-0 flex-1 overflow-y-auto">
            {renderPanel()}
          </div>
        </main>

        <section
          aria-label="Visualização do currículo"
          className={clsx("min-w-0 flex-1 xl:block", mobileView === "preview" ? "block" : "hidden")}
        >
          <ResumePreview
            resume={draft}
            selected={current}
            onSelect={selectTarget}
          />
        </section>
      </div>
    </div>
  );
};

