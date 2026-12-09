import type { ResumeDto } from "@curriculo/shared";
import { SectionItems } from "./SectionItems";
import { baseThemeStyle, contactValues, displaySerif, sectionGapClass } from "./template-utils";

/** Elegante: nome grande em serifa fina, cargo espacado e titulos com filete. Uma coluna (ATS). */
export const ElegantTemplate = ({ resume }: { resume: ResumeDto }) => {
  const { header } = resume.content;
  const { theme } = resume;
  const contacts = contactValues(header);

  return (
    <article className="h-full bg-white px-10 py-9" style={baseThemeStyle(theme)}>
      <header data-edit-header className="pb-5">
        <h1 className="text-[2.5em] font-normal leading-none tracking-tight break-words" style={{ fontFamily: displaySerif }}>
          {header.fullName}
        </h1>
        {header.role ? (
          <p className="mt-2.5 text-[0.82em] font-semibold uppercase tracking-[0.3em] break-words" style={{ color: theme.primaryColor }}>
            {header.role}
          </p>
        ) : null}
        <div aria-hidden className="mt-4 h-px w-16" style={{ background: theme.primaryColor }} />
        {contacts.length > 0 ? <p className="mt-3 text-[0.82em] opacity-75 break-words">{contacts.join("  ·  ")}</p> : null}
      </header>

      <div className={sectionGapClass(theme)}>
        {resume.content.sections.map((section) => (
          <section
            key={section.id}
            data-section-id={section.id}
            data-page-break={section.pageBreakBefore ? "true" : undefined}
          >
            <h2
              className="mb-2 flex items-center gap-3 text-[0.78em] font-semibold uppercase tracking-[0.25em]"
              style={{ color: theme.secondaryColor }}
            >
              <span className="shrink-0">{section.title}</span>
              <span aria-hidden className="h-px flex-1" style={{ background: `${theme.primaryColor}40` }} />
            </h2>
            <SectionItems section={section} datesRight skillStyle="inline" />
          </section>
        ))}
      </div>
    </article>
  );
};
