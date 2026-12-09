import { memo, useEffect, useRef, useState } from "react";
import type { ResumeDto, TemplateId } from "@curriculo/shared";
import clsx from "clsx";
import { ResumeDocument } from "./ResumeDocument";
import { resolvePageSettings } from "./page-settings";

interface ResumeThumbnailProps {
  resume: ResumeDto;
  /** Mostra o curriculo em outro template (galeria). */
  templateId?: TemplateId;
  /** So renderiza quando chega perto da tela (listas longas). */
  lazy?: boolean;
  className?: string;
}

/** Primeira pagina do curriculo, reduzida para caber na largura disponivel. */
export const ResumeThumbnail = memo(({ resume, templateId, lazy, className }: ResumeThumbnailProps) => {
  const frameRef = useRef<HTMLDivElement | null>(null);
  const [frameWidth, setFrameWidth] = useState(0);
  const [visible, setVisible] = useState(!lazy);
  const page = resolvePageSettings(resume.theme);

  useEffect(() => {
    const node = frameRef.current;
    if (!node) {
      return;
    }

    const observer = new ResizeObserver(([entry]) => setFrameWidth(entry.contentRect.width));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const node = frameRef.current;
    if (visible || !node) {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [visible]);

  const zoom = frameWidth / page.width;

  return (
    <div
      ref={frameRef}
      aria-hidden
      className={clsx("pointer-events-none relative w-full overflow-hidden bg-white", className)}
      style={{ aspectRatio: `${page.width} / ${page.height}` }}
    >
      {frameWidth > 0 && visible ? (
        <div className="absolute left-0 top-0 origin-top-left" style={{ transform: `scale(${zoom})` }}>
          <ResumeDocument resume={templateId ? { ...resume, templateId } : resume} mode="thumbnail" />
        </div>
      ) : null}
    </div>
  );
});

ResumeThumbnail.displayName = "ResumeThumbnail";
