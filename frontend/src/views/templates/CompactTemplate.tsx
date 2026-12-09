import type { ResumeDto } from "@curriculo/shared";
import { SectionItems } from "./SectionItems";
import { baseThemeStyle, contactValues } from "./template-utils";

/**
 * Compacto: titulo da secao numa coluna estreita a esquerda e conteudo ao lado, com pouco espaco.
 * Cabe mais em uma pagina. A leitura continua linear (titulo, depois conteudo), entao serve para ATS.
 */
export const CompactTemplate = ({ resume }: { resume: ResumeDto }) => {
  const { header } = resume.content;
  const { theme } = resume;
  const contacts = contactValues(header);

  return (
    <article className="h-full bg-white px-7 py-6" style={{ ...baseThemeStyle(theme), lineHeight: 1.3 }}>
      <header
        data-edit-header
        className="flex items-end justify-between gap-4 border-b-2 pb-2"
        style={{ borderColor: theme.primaryColor }}
      >
        <div className="min-w-0">
          <h1 className="text-[1.8em] font-bold leading-tight break-words">{header.fullName}</h1>
          {header.role ? (
            <p className="font-semibold break-words" style={{ color: theme.secondaryColor }}>
              {header.role}
            </p>
          ) : null}
        </div>
        {contacts.length > 0 ? (
          <div className="max-w-[45%] text-right text-[0.8em] leading-snug break-words">
            {contacts.map((value) => (
              <p key={value}>{value}</p>
            ))}
          </div>
        ) : null}
      </header>

      <div className={theme.spacing === "comfortable" ? "mt-3 space-y-3" : "mt-3 space-y-2"}>
        {resume.content.sections.map((section) => (
          <section
            key={section.id}
            data-section-id={section.id}
            data-page-break={section.pageBreakBefore ? "true" : undefined}
            className="grid grid-cols-[22%_1fr] gap-3"
          >
            <h2
              className="pt-[0.15em] text-[0.75em] font-bold uppercase tracking-[0.12em] break-words"
              style={{ color: theme.primaryColor }}
            >
              {section.title}
            </h2>
            <SectionItems section={section} datesRight skillStyle="inline" gapClassName="space-y-1.5" />
          </section>
        ))}
      </div>
    </article>
  );
};
