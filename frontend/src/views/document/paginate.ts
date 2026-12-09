/**
 * Paginacao compartilhada entre o preview e o PDF.
 *
 * O curriculo e renderizado como um fluxo continuo. Este modulo empurra para a pagina seguinte
 * toda secao ou item que cruzaria o fim de uma pagina (ou que comecaria na margem da pagina):
 * - no preview ("screen"), o empurrao vira margem extra, entao o usuario ve onde cada pagina termina;
 * - na impressao, vira `break-before: page` + a margem do topo, e o Chrome nao precisa decidir
 *   nenhuma quebra sozinho. Assim o PDF sai igual ao preview.
 *
 * Marcadores usados nos templates:
 * - [data-section-id]: secao (tenta manter inteira na mesma pagina);
 * - [data-page-break="true"]: secao que deve comecar numa pagina nova;
 * - [data-pdf-item]: item de uma secao (unidade minima, nunca cortada se couber numa pagina).
 */

export interface PaginateOptions {
  pageWidth: number;
  pageHeight: number;
  /** Espaco livre no rodape de cada pagina e no topo das seguintes (px da pagina). */
  margin: number;
  /** Escala do conteudo (CSS zoom): margens inline sao px do proprio elemento. */
  scale: number;
}

export interface PaginationResult {
  pageCount: number;
  /** Fim do conteudo, em px da pagina. */
  contentBottom: number;
}

const PUSH_ATTR = "data-pdf-push";
const EPSILON = 0.5;

/** Remove os empurroes aplicados por uma paginacao anterior. */
export const clearPagination = (root: HTMLElement): void => {
  root.querySelectorAll<HTMLElement>(`[${PUSH_ATTR}]`).forEach((element) => {
    element.style.marginTop = element.dataset.pdfPushOriginal ?? "";
    element.style.breakBefore = "";
    element.removeAttribute(PUSH_ATTR);
    delete element.dataset.pdfPushOriginal;
  });
};

/**
 * `root` e a folha (sem zoom, largura = pageWidth). Ela pode estar escalada por transform no preview:
 * as medidas sao convertidas para px da pagina.
 */
export const paginate = (root: HTMLElement, { pageWidth, pageHeight, margin, scale }: PaginateOptions): PaginationResult => {
  const visualScale = root.getBoundingClientRect().width / pageWidth || 1;
  const contentHeight = pageHeight - 2 * margin;

  const box = (element: HTMLElement) => {
    const origin = root.getBoundingClientRect().top;
    const rect = element.getBoundingClientRect();
    return { top: (rect.top - origin) / visualScale, bottom: (rect.bottom - origin) / visualScale };
  };

  const pageIndexOf = (y: number) => Math.max(0, Math.floor(y / pageHeight));
  const contentStart = (page: number) => page * pageHeight + (page > 0 ? margin : 0);
  const contentEnd = (page: number) => (page + 1) * pageHeight - margin;

  /** Move o elemento (so para baixo) para comecar exatamente em `target` (px da pagina). */
  const pushTo = (element: HTMLElement, target: number) => {
    if (!element.hasAttribute(PUSH_ATTR)) {
      element.dataset.pdfPushOriginal = element.style.marginTop;
      element.setAttribute(PUSH_ATTR, "");
    }

    // Parte de margem zero e corrige pela posicao medida; as passadas seguintes absorvem arredondamentos.
    let marginPx = 0;
    element.style.marginTop = "0px";
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const delta = target - box(element).top;
      if (Math.abs(delta) < EPSILON) {
        break;
      }

      marginPx += delta / scale;
      element.style.marginTop = `${marginPx}px`;
    }
  };

  /** Se o bloco cruza o fim da pagina (ou comeca numa margem), retorna para onde empurra-lo. */
  const pushTarget = (top: number, bottom: number): number | null => {
    const page = pageIndexOf(top);

    if (page > 0 && top < contentStart(page) - EPSILON) {
      return contentStart(page);
    }

    if (top >= contentEnd(page) - EPSILON) {
      return contentStart(page + 1);
    }

    return bottom > contentEnd(page) + EPSILON ? contentStart(page + 1) : null;
  };

  for (const section of Array.from(root.querySelectorAll<HTMLElement>("[data-section-id]"))) {
    let { top, bottom } = box(section);

    if (section.dataset.pageBreak === "true" && top > contentStart(pageIndexOf(top)) + EPSILON) {
      pushTo(section, contentStart(pageIndexOf(top) + 1));
      ({ top, bottom } = box(section));
    }

    const target = pushTarget(top, bottom);
    if (target === null) {
      continue;
    }

    const items = Array.from(section.querySelectorAll<HTMLElement>("[data-pdf-item]"));

    // Secao de um item so: vai inteira (se couber numa pagina).
    if (items.length <= 1) {
      if (bottom - top <= contentHeight) {
        pushTo(section, target);
      }
      continue;
    }

    // Varios itens: quebra entre itens, como o "manter com o proximo" de editores de texto.
    // O titulo acompanha o primeiro item; o acabamento da secao (padding/borda) acompanha o ultimo.
    items.forEach((item, index) => {
      const itemBox = box(item);
      if (index === items.length - 1) {
        itemBox.bottom = Math.max(itemBox.bottom, box(section).bottom);
      }
      const itemTarget = pushTarget(itemBox.top, itemBox.bottom);

      if (itemTarget === null || itemBox.bottom - itemBox.top > contentHeight) {
        return;
      }

      const sectionTop = box(section).top;
      if (index === 0 && sectionTop > contentStart(pageIndexOf(sectionTop)) + EPSILON) {
        pushTo(section, contentStart(pageIndexOf(sectionTop) + 1));
      } else {
        pushTo(item, itemTarget);
      }
    });
  }

  const contentBottom = Array.from(root.querySelectorAll<HTMLElement>("[data-section-id], [data-edit-header]")).reduce(
    (max, element) => Math.max(max, box(element).bottom),
    0
  );

  return { pageCount: Math.max(1, Math.ceil((contentBottom - EPSILON) / pageHeight)), contentBottom };
};

/**
 * Converte os empurroes em quebras de pagina reais para a impressao:
 * o elemento passa a comecar numa pagina nova, com a margem do topo.
 */
export const applyPrintBreaks = (root: HTMLElement, { margin, scale }: Pick<PaginateOptions, "margin" | "scale">): void => {
  root.querySelectorAll<HTMLElement>(`[${PUSH_ATTR}]`).forEach((element) => {
    element.style.breakBefore = "page";
    element.style.marginTop = `${margin / scale}px`;
  });
};
