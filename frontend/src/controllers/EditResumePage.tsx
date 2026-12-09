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
  listVersionsRequest,
  restoreVersionRequest,
  updateResumeRequest
} from "../models/resumes";
import type { EditorTarget } from "../models/utils/editor-target";
import { checkResume, type CheckAction } from "../models/utils/ats-check";
import { createSection } from "../models/utils/resume-editor";
import { resumeJsonFileName, toResumeJson } from "../models/utils/resume-json";
import { useAutosave } from "../models/utils/use-autosave";
import { useUndoable, type ChangeKind } from "../models/utils/use-undoable";
import { AtsPanel } from "../views/editor/AtsPanel";
import { EditorNav } from "../views/editor/EditorNav";
import { EditorTopBar } from "../views/editor/EditorTopBar";
import { HeaderEditor } from "../views/editor/HeaderEditor";
import { ImportPanel } from "../views/editor/ImportPanel";
import { JobMatchPanel } from "../views/editor/JobMatchPanel";
import { PanelShell } from "../views/editor/PanelShell";
import { SectionPanel } from "../views/editor/SectionPanel";
import { ShareDialog } from "../views/editor/ShareDialog";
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
  const [shareOpen, setShareOpen] = useState(false);
  const loadedId = useRef<string | null>(null);
  // Documento fora da tela usado pelo painel de aparencia para contar paginas e "ajustar a 1 pagina"
  // (o preview pode estar oculto no celular).
  const measureRef = useRef<ResumeDocumentHandle | null>(null);
  // Ultimo rascunho, para o "Desfazer" dos toasts saber se a mudanca ainda e a mais recente.
  const draftRef = useRef(draft);
  draftRef.current = draft;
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

  const handleExport = async (format: "pdf" | "docx" | "json") => {
    if (!id || !draft) {
      return;
    }

    if (format === "json") {
      // Gerado aqui mesmo, a partir do rascunho atual.
      downloadBlob(new Blob([toResumeJson(draft)], { type: "application/json" }), resumeJsonFileName(draft));
      return;
    }

    setExporting(true);
    try {
      // PDF e DOCX sao gerados a partir do que esta salvo no servidor.
      await flush();
      const { blob, fileName } = await downloadExportRequest(id, format);
      downloadBlob(blob, fileName);
    } catch (error) {
      showToast({ tone: "error", message: errorMessage(error, `Falha ao exportar o ${format.toUpperCase()}.`) });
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

  // Badge do item "Checagem ATS": problemas + avisos.
  const checkCount = useMemo(
    () => (draft ? checkResume(draft).issues.filter((issue) => issue.severity !== "info").length : 0),
    [draft]
  );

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

  /**
   * Aplica uma mudanca pontual (um passo de desfazer) com "Desfazer" no toast. O toast so desfaz
   * se essa mudanca ainda for a ultima; senao, desfaria outra edicao feita depois.
   */
  const applyChange = (next: ResumeDto, message: string) => {
    setDraft(() => next, "discrete");
    showToast({
      message,
      actionLabel: "Desfazer",
      onAction: () => {
        if (draftRef.current === next) {
          undo();
        } else {
          showToast({ message: "Houve outras alterações depois. Use ⌘/Ctrl Z para desfazer passo a passo." });
        }
      }
    });
  };

  const withSections = (sections: ResumeSection[]): ResumeDto => ({ ...draft, content: { ...draft.content, sections } });

  const runCheckAction = (action: CheckAction) => {
    switch (action.kind) {
      case "open":
        selectTarget(action.target);
        return;
      case "addSection":
        addSection(action.type);
        return;
      case "template":
        applyChange({ ...draft, templateId: action.templateId }, "Template trocado.");
        return;
      case "renameSection":
        applyChange(
          withSections(sections.map((section) => (section.id === action.sectionId ? { ...section, title: action.title } : section))),
          `Seção renomeada para “${action.title}”.`
        );
        return;
      case "scale":
        applyChange({ ...draft, theme: { ...draft.theme, contentScale: action.value } }, `Escala ajustada para ${Math.round(action.value * 100)}%.`);
        return;
    }
  };

  /** Termo da vaga -> lista de habilidades (cria a secao se nao existir). */
  const addSkill = (term: string) => {
    const skills = sections.find((section) => section.type === "skills");
    let next: ResumeSection[];

    if (!skills) {
      const section = createSection("skills");
      section.items[0].fields.name = term;
      next = [...sections, section];
    } else {
      const [first, ...rest] = skills.items;
      const current = first?.fields.name?.trim() ?? "";
      const updatedFirst = first
        ? { ...first, fields: { ...first.fields, name: current ? `${current}, ${term}` : term } }
        : { ...createSection("skills").items[0], fields: { name: term } };
      next = sections.map((section) => (section.id === skills.id ? { ...section, items: [updatedFirst, ...rest] } : section));
    }

    applyChange(withSections(next), `“${term}” adicionado às habilidades.`);
  };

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
            resumeId={draft.id}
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
      case "ats":
        return <AtsPanel resume={draft} onAction={runCheckAction} />;
      case "match":
        return <JobMatchPanel resume={draft} onAddSkill={addSkill} />;
      case "import":
        return (
          <ImportPanel
            resume={draft}
            onApply={(next, parts) => applyChange(next, `Importação aplicada (${parts} ${parts === 1 ? "parte" : "partes"}).`)}
          />
        );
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
    onReorderSections: (next: ResumeSection[]) => setSections(() => next, "discrete"),
    checkCount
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
        onExport={(format) => void handleExport(format)}
        onShare={() => setShareOpen(true)}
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

      <ShareDialog resumeId={id} open={shareOpen} onClose={() => setShareOpen(false)} />
    </div>
  );
};
