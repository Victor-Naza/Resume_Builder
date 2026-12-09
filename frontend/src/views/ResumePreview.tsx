import { useEffect, useRef, useState } from "react";
import type { ResumeDto } from "@curriculo/shared";
import type { EditorTarget } from "../models/utils/editor-target";
import { ResumeDocument } from "./document/ResumeDocument";
import type { PaginationResult } from "./document/paginate";
import { PAGE_SIZES, resolvePageSettings } from "./document/page-settings";

const ZOOM_STEP = 0.1;
const MIN_ZOOM = 0.3;
const MAX_ZOOM = 1.8;
/** Padding horizontal da area de rolagem (px). */
const CANVAS_PADDING = 24;

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

type ZoomMode = "fit" | number;

const targetSelector = (target: EditorTarget | undefined): string | null => {
  if (target?.kind === "section") {
    return `[data-section-id="${CSS.escape(target.id)}"]`;
  }

  return target?.kind === "header" ? "[data-edit-header]" : null;
};

const toolbarButton = "rounded-full border border-black/15 bg-white px-2 py-0.5 text-xs font-semibold text-ink";

const ZoomControls = ({
  zoom,
  mode,
  onChange
}: {
  zoom: number;
  mode: ZoomMode;
  onChange: (mode: ZoomMode) => void;
}) => (
  <>
    <button
      type="button"
      aria-label="Diminuir zoom"
      onClick={() => onChange(clamp(Number((zoom - ZOOM_STEP).toFixed(2)), MIN_ZOOM, MAX_ZOOM))}
      className={toolbarButton}
    >
      -
    </button>
    <span className="min-w-12 text-center text-xs font-semibold text-ink/80">{Math.round(zoom * 100)}%</span>
    <button
      type="button"
      aria-label="Aumentar zoom"
      onClick={() => onChange(clamp(Number((zoom + ZOOM_STEP).toFixed(2)), MIN_ZOOM, MAX_ZOOM))}
      className={toolbarButton}
    >
      +
    </button>
    <button
      type="button"
      onClick={() => onChange("fit")}
      aria-pressed={mode === "fit"}
      className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${
        mode === "fit" ? "border-teal bg-teal/10 text-teal" : "border-black/15 bg-white text-ink"
      }`}
    >
      Ajustar
    </button>
  </>
);

interface CanvasProps {
  resume: ResumeDto;
  onFitZoom: (zoom: number) => void;
  zoom: number;
  pageCount: number;
  onLayout?: (layout: PaginationResult) => void;
  sheetRef?: React.Ref<HTMLDivElement>;
  onClick?: React.MouseEventHandler<HTMLDivElement>;
  interactive?: boolean;
}

/** Area de rolagem com a folha escalada. O zoom "fit" acompanha a largura disponivel. */
const PreviewCanvas = ({ resume, onFitZoom, zoom, pageCount, onLayout, sheetRef, onClick, interactive }: CanvasProps) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const page = resolvePageSettings(resume.theme);

  useEffect(() => {
    const node = scrollRef.current;
    if (!node) {
      return;
    }

    const observer = new ResizeObserver(([entry]) => {
      const available = entry.contentRect.width - CANVAS_PADDING;
      onFitZoom(clamp(Number((available / page.width).toFixed(3)), MIN_ZOOM, MAX_ZOOM));
    });

    observer.observe(node);
    return () => observer.disconnect();
  }, [onFitZoom, page.width]);

  return (
    <div ref={scrollRef} className="h-full overflow-auto bg-slate-100 p-3">
      <div
        className="mx-auto"
        style={{ width: Math.round(page.width * zoom), height: Math.round(pageCount * page.height * zoom) }}
      >
        <div className="origin-top-left" style={{ width: page.width, transform: `scale(${zoom})` }}>
          <ResumeDocument
            ref={sheetRef}
            resume={resume}
            onLayout={onLayout}
            onClick={onClick}
            className={`shadow-md ${interactive ? "resume-canvas" : ""}`}
          />
        </div>
      </div>
    </div>
  );
};

interface ResumePreviewProps {
  resume: ResumeDto;
  /** Parte destacada no preview (a que esta aberta no editor). */
  selected?: EditorTarget;
  /** Clique numa secao ou no cabecalho do preview abre essa parte no editor. */
  onSelect?: (target: EditorTarget) => void;
  /** Resultado de cada paginacao (numero de paginas e fim do conteudo). */
  onLayout?: (layout: PaginationResult) => void;
}

export const ResumePreview = ({ resume, selected, onSelect, onLayout }: ResumePreviewProps) => {
  const [zoomMode, setZoomMode] = useState<ZoomMode>("fit");
  const [fitZoom, setFitZoom] = useState(1);
  const [expandedMode, setExpandedMode] = useState<ZoomMode>("fit");
  const [expandedFit, setExpandedFit] = useState(1);
  const [pageCount, setPageCount] = useState(1);
  const [isExpanded, setIsExpanded] = useState(false);
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const onLayoutRef = useRef(onLayout);
  onLayoutRef.current = onLayout;

  const zoom = zoomMode === "fit" ? fitZoom : zoomMode;
  const expandedZoom = expandedMode === "fit" ? expandedFit : expandedMode;
  const formatLabel = PAGE_SIZES[resolvePageSettings(resume.theme).format].label;
  const pagesLabel = `${pageCount} ${pageCount === 1 ? "página" : "páginas"} · ${formatLabel}`;

  const [handleLayout] = useState(() => (layout: PaginationResult) => {
    setPageCount(layout.pageCount);
    onLayoutRef.current?.(layout);
  });

  useEffect(() => {
    if (!isExpanded) {
      return;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsExpanded(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isExpanded]);

  // Destaca no preview a parte aberta no editor e rola ate ela se estiver fora de vista.
  useEffect(() => {
    const sheet = sheetRef.current;
    if (!sheet) {
      return;
    }

    sheet.querySelectorAll("[data-selected]").forEach((element) => element.removeAttribute("data-selected"));
    const selector = targetSelector(selected);
    const element = selector ? sheet.querySelector<HTMLElement>(selector) : null;

    if (element) {
      element.setAttribute("data-selected", "true");
      element.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }, [selected, resume]);

  const handleCanvasClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!onSelect) {
      return;
    }

    const element = event.target as HTMLElement;
    const sectionId = element.closest<HTMLElement>("[data-section-id]")?.dataset.sectionId;

    if (sectionId) {
      onSelect({ kind: "section", id: sectionId });
    } else if (element.closest("[data-edit-header]")) {
      onSelect({ kind: "header" });
    }
  };

  return (
    <>
      <div className="flex h-full min-h-0 w-full min-w-0 flex-col bg-slate-100">
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-black/10 bg-white px-3 py-2">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-ink/60">
            Visualização
            {onSelect ? (
              <span className="ml-2 hidden font-normal normal-case tracking-normal text-ink/45 md:inline">
                Clique numa parte para editar
              </span>
            ) : null}
          </p>
          <div className="flex items-center gap-1">
            <ZoomControls zoom={zoom} mode={zoomMode} onChange={setZoomMode} />
            <span className="ml-1 text-[11px] font-semibold text-ink/60" data-testid="page-count">
              {pagesLabel}
            </span>
            <button
              type="button"
              onClick={() => setIsExpanded(true)}
              className={`hidden sm:inline-block ${toolbarButton}`}
            >
              Ampliar
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1">
          <PreviewCanvas
            resume={resume}
            zoom={zoom}
            onFitZoom={setFitZoom}
            pageCount={pageCount}
            onLayout={handleLayout}
            sheetRef={sheetRef}
            onClick={handleCanvasClick}
            interactive={Boolean(onSelect)}
          />
        </div>
      </div>

      {isExpanded && (
        <div className="fixed inset-0 z-50 bg-black/45 p-4" onClick={() => setIsExpanded(false)}>
          <div
            role="dialog"
            aria-label="Visualização ampliada"
            onClick={(event) => event.stopPropagation()}
            className="mx-auto flex h-full w-[min(96vw,1200px)] flex-col overflow-hidden rounded-2xl border border-black/10 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2 border-b border-black/10 px-3 py-2">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-ink/70">Visualização ampliada</p>
              <div className="flex items-center gap-1">
                <ZoomControls zoom={expandedZoom} mode={expandedMode} onChange={setExpandedMode} />
                <span className="ml-1 text-[11px] font-semibold text-ink/60">{pagesLabel}</span>
                <button type="button" onClick={() => setIsExpanded(false)} className={`ml-1 ${toolbarButton}`}>
                  Fechar
                </button>
              </div>
            </div>
            <div className="min-h-0 flex-1">
              <PreviewCanvas
                resume={resume}
                zoom={expandedZoom}
                onFitZoom={setExpandedFit}
                pageCount={pageCount}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
};
