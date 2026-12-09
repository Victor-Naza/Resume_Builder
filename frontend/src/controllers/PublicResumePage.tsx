import { useEffect, useRef, useState } from "react";
import type { ResumeDto } from "@curriculo/shared";
import { ArrowDownTrayIcon } from "@heroicons/react/20/solid";
import { useQuery } from "@tanstack/react-query";
import { useParams } from "react-router-dom";
import { getPublicResumeRequest, publicPdfUrl } from "../models/resumes";
import { ResumeDocument } from "../views/document/ResumeDocument";
import { resolvePageSettings } from "../views/document/page-settings";

/** Pagina aberta por quem recebeu o link: so leitura, sem login, fora de buscadores. */
export const PublicResumePage = () => {
  const { token = "" } = useParams<{ token: string }>();
  const query = useQuery({
    queryKey: ["public-resume", token],
    queryFn: () => getPublicResumeRequest(token),
    retry: false,
    staleTime: Number.POSITIVE_INFINITY
  });
  const frameRef = useRef<HTMLDivElement | null>(null);
  const [frameWidth, setFrameWidth] = useState(0);
  const [pageCount, setPageCount] = useState(1);

  useEffect(() => {
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, nofollow";
    document.head.appendChild(meta);
    return () => meta.remove();
  }, []);

  useEffect(() => {
    const node = frameRef.current;
    if (!node) {
      return;
    }
    const observer = new ResizeObserver(([entry]) => setFrameWidth(entry.contentRect.width));
    observer.observe(node);
    return () => observer.disconnect();
  }, [query.data]);

  const data = query.data;
  const name = data?.content.header.fullName.trim() || data?.title || "Currículo";

  useEffect(() => {
    if (data) {
      document.title = `${name} · Currículo`;
    }
  }, [data, name]);

  if (query.isLoading) {
    return <p className="grid min-h-screen place-items-center text-sm text-ink/60">Carregando currículo…</p>;
  }

  if (!data) {
    return (
      <div className="grid min-h-screen place-items-center p-6 text-center">
        <div>
          <h1 className="font-heading text-2xl font-bold text-ink">Link indisponível</h1>
          <p className="mt-2 text-sm text-ink/65">Este link não existe ou foi desativado por quem o compartilhou.</p>
        </div>
      </div>
    );
  }

  const resume: ResumeDto = { ...data, id: token, userId: "", createdAt: data.updatedAt };
  const page = resolvePageSettings(resume.theme);
  const zoom = frameWidth ? Math.min(1, (frameWidth - 24) / page.width) : 1;

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-black/10 bg-white px-4 py-3">
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-heading text-base font-bold text-ink">{name}</h1>
          <p className="text-xs text-ink/55">Atualizado em {new Date(data.updatedAt).toLocaleDateString("pt-BR")}</p>
        </div>
        <a
          href={publicPdfUrl(token)}
          className="flex items-center gap-1.5 rounded-lg bg-teal px-3 py-2 text-sm font-semibold text-white transition hover:bg-teal/90"
        >
          <ArrowDownTrayIcon className="h-4 w-4" aria-hidden />
          Baixar PDF
        </a>
      </header>

      <main ref={frameRef} className="mx-auto max-w-[900px] px-3 py-6">
        {frameWidth > 0 ? (
          <div className="mx-auto" style={{ width: page.width * zoom, height: pageCount * page.height * zoom }}>
            <div className="origin-top-left" style={{ width: page.width, transform: `scale(${zoom})` }}>
              <ResumeDocument resume={resume} className="shadow-md" onLayout={(layout) => setPageCount(layout.pageCount)} />
            </div>
          </div>
        ) : null}
      </main>
    </div>
  );
};
