import type { PageFormat, PageMargin, ResumeTheme } from "@curriculo/shared";

/**
 * Tamanhos em px CSS (96 dpi), iguais aos que o Chrome usa para gerar o PDF.
 * A4 = 210 x 297 mm; Carta = 8.5 x 11 pol.
 */
export const PAGE_SIZES: Record<PageFormat, { width: number; height: number; cssSize: string; label: string }> = {
  a4: { width: (210 * 96) / 25.4, height: (297 * 96) / 25.4, cssSize: "A4", label: "A4" },
  letter: { width: 816, height: 1056, cssSize: "letter", label: "Carta (EUA)" }
};

/** Espaco livre (px) no rodape de cada pagina e no topo das paginas seguintes. */
export const PAGE_MARGINS: Record<PageMargin, { px: number; label: string }> = {
  narrow: { px: 24, label: "Estreita" },
  normal: { px: 40, label: "Normal" },
  wide: { px: 64, label: "Larga" }
};

export interface PageSettings {
  format: PageFormat;
  width: number;
  height: number;
  cssSize: string;
  margin: number;
  scale: number;
}

export const resolvePageSettings = (theme: ResumeTheme): PageSettings => {
  const format = theme.pageFormat ?? "a4";
  const size = PAGE_SIZES[format];

  return {
    format,
    width: size.width,
    height: size.height,
    cssSize: size.cssSize,
    margin: PAGE_MARGINS[theme.pageMargin ?? "normal"].px,
    scale: theme.contentScale ?? 1
  };
};
