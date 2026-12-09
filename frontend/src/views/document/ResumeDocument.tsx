import { forwardRef, useCallback, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import type { ResumeDto } from "@curriculo/shared";
import { ResumeTemplate } from "../templates/ResumeTemplate";
import { applyPrintBreaks, clearPagination, paginate, type PaginationResult } from "./paginate";
import { resolvePageSettings } from "./page-settings";

/** Faixa (px da pagina) que separa visualmente as paginas no preview. */
const PAGE_GAP = 16;

export type ResumeDocumentMode = "screen" | "print" | "thumbnail";

export interface ResumeDocumentHandle {
  /**
   * Pagina o documento como se a escala do conteudo fosse `scale` e devolve o resultado, sem
   * alterar o curriculo (a tela nao e pintada no meio). Usado para "ajustar a 1 pagina".
   */
  measure: (scale: number) => PaginationResult | null;
}

interface ResumeDocumentProps {
  resume: ResumeDto;
  /**
   * - screen: folhas paginadas para o preview do editor;
   * - print: quebras de pagina reais, para o PDF (rota /print);
   * - thumbnail: so a primeira pagina, sem paginar (galeria de templates).
   */
  mode?: ResumeDocumentMode;
  /** Chamado depois de cada paginacao (screen e print). */
  onLayout?: (layout: PaginationResult) => void;
  className?: string;
  onClick?: React.MouseEventHandler<HTMLDivElement>;
  handleRef?: React.Ref<ResumeDocumentHandle>;
}

/**
 * Documento do curriculo: a mesma marcacao e a mesma paginacao alimentam o preview e o PDF.
 * O ref aponta para a folha (largura = largura da pagina).
 */
export const ResumeDocument = forwardRef<HTMLDivElement, ResumeDocumentProps>(
  ({ resume, mode = "screen", onLayout, className, onClick, handleRef }, ref) => {
    const page = resolvePageSettings(resume.theme);
    const sheetRef = useRef<HTMLDivElement | null>(null);
    const contentRef = useRef<HTMLDivElement | null>(null);
    const [pageCount, setPageCount] = useState(1);
    const onLayoutRef = useRef(onLayout);
    onLayoutRef.current = onLayout;

    useImperativeHandle(ref, () => sheetRef.current as HTMLDivElement);

    const { width, height, margin, scale } = page;

    const run = useCallback(() => {
      const sheet = sheetRef.current;
      // Oculta (ex.: aba "Editar" no celular): nao da para medir; repagina quando aparecer.
      if (!sheet || mode === "thumbnail" || sheet.getBoundingClientRect().width === 0) {
        return;
      }

      clearPagination(sheet);
      const layout = paginate(sheet, { pageWidth: width, pageHeight: height, margin, scale });
      if (mode === "print") {
        applyPrintBreaks(sheet, { margin, scale });
      }

      setPageCount(layout.pageCount);
      onLayoutRef.current?.(layout);
    }, [mode, width, height, margin, scale]);

    useImperativeHandle(
      handleRef,
      () => ({
        measure: (nextScale: number) => {
          const sheet = sheetRef.current;
          const content = contentRef.current;
          if (!sheet || !content || sheet.getBoundingClientRect().width === 0) {
            return null;
          }

          const previous = { width: content.style.width, zoom: content.style.zoom };
          content.style.width = `${width / nextScale}px`;
          content.style.zoom = String(nextScale);
          clearPagination(sheet);
          const layout = paginate(sheet, { pageWidth: width, pageHeight: height, margin, scale: nextScale });
          content.style.width = previous.width;
          content.style.zoom = previous.zoom;
          run();
          return layout;
        }
      }),
      [run, width, height, margin]
    );

    // Folha que estava oculta e apareceu: pagina de novo.
    useLayoutEffect(() => {
      const sheet = sheetRef.current;
      if (!sheet || mode === "thumbnail") {
        return;
      }

      let lastWidth = sheet.getBoundingClientRect().width;
      const observer = new ResizeObserver(() => {
        const nextWidth = sheet.getBoundingClientRect().width;
        if (nextWidth !== lastWidth) {
          lastWidth = nextWidth;
          run();
        }
      });
      observer.observe(sheet);
      return () => observer.disconnect();
    }, [run, mode]);

    // Repagina a cada mudanca do curriculo, antes da pintura (sem "pulo" no preview).
    useLayoutEffect(() => {
      if (mode === "screen") {
        run();
      }
    }, [run, resume, mode]);

    // Fontes web mudam as medidas: pagina de novo quando terminarem de carregar.
    useLayoutEffect(() => {
      if (mode === "thumbnail") {
        return;
      }

      let active = true;
      const rerun = () => {
        if (active) {
          run();
        }
      };

      void document.fonts.ready.then(rerun);
      document.fonts.addEventListener("loadingdone", rerun);
      return () => {
        active = false;
        document.fonts.removeEventListener("loadingdone", rerun);
      };
    }, [run, resume, mode]);

    const pages = mode === "thumbnail" ? 1 : pageCount;
    // No PDF a altura fica 1px abaixo do total, para o arredondamento nao gerar uma pagina em branco.
    const totalHeight = mode === "print" ? Math.floor(pages * height) - 1 : pages * height;

    return (
      <div
        ref={sheetRef}
        onClick={onClick}
        className={["resume-sheet theme-light relative bg-white", mode === "thumbnail" ? "overflow-hidden" : "", className ?? ""].join(" ")}
        style={{ width, height: totalHeight }}
      >
        <div ref={contentRef} style={{ width: width / scale, height: totalHeight / scale, zoom: scale }}>
          <ResumeTemplate resume={resume} />
        </div>

        {mode === "screen" &&
          Array.from({ length: pages - 1 }, (_, index) => (
            <div
              key={index}
              aria-hidden
              className="resume-page-gap pointer-events-none absolute -left-8 -right-8 flex items-center justify-end"
              style={{ top: (index + 1) * height - PAGE_GAP / 2, height: PAGE_GAP }}
            >
              <span className="mr-10 text-[10px] font-semibold uppercase tracking-[0.08em] text-[rgb(var(--c-gap-ink)/0.45)]">
                Página {index + 2}
              </span>
            </div>
          ))}
      </div>
    );
  }
);

ResumeDocument.displayName = "ResumeDocument";
