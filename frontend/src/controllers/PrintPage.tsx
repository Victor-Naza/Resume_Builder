import { useEffect, useState } from "react";
import type { ResumeDto } from "@curriculo/shared";
import { ResumeDocument } from "../views/document/ResumeDocument";
import { resolvePageSettings } from "../views/document/page-settings";

declare global {
  interface Window {
    /** Curriculo injetado pelo backend (Puppeteer) antes de a pagina carregar. */
    __RESUME_PRINT__?: ResumeDto;
    /** Fica true quando fontes e paginacao terminaram: o backend so gera o PDF depois disso. */
    __RESUME_PRINT_READY__?: boolean;
    __RESUME_PRINT_PAGES__?: number;
  }
}

/**
 * Rota usada so pelo gerador de PDF: renderiza o mesmo documento do preview, com quebras reais.
 * Nao exige login: o backend injeta o curriculo ja autorizado.
 */
export const PrintPage = () => {
  const [resume] = useState(() => window.__RESUME_PRINT__ ?? null);

  useEffect(() => {
    document.documentElement.classList.add("print-route");
    return () => document.documentElement.classList.remove("print-route");
  }, []);

  if (!resume) {
    return <p className="p-6 text-sm text-ink/70">Nenhum currículo para imprimir.</p>;
  }

  const page = resolvePageSettings(resume.theme);

  return (
    <>
      <style>{`@page { size: ${page.cssSize}; margin: 0; }`}</style>
      <ResumeDocument
        resume={resume}
        mode="print"
        onLayout={({ pageCount }) => {
          window.__RESUME_PRINT_PAGES__ = pageCount;
          window.__RESUME_PRINT_READY__ = true;
        }}
      />
    </>
  );
};
