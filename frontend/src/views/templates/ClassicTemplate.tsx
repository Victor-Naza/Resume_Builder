import type { ResumeDto } from "@curriculo/shared";
import { SectionItems } from "./SectionItems";
import { baseThemeStyle, contactValues, sectionGapClass, serifHeading } from "./template-utils";

/** Classico: nome centralizado em serifa, filete duplo e titulos sublinhados. Uma coluna (ATS). */
export const ClassicTemplate = ({ resume }: { resume: ResumeDto }) => {
  const { header } = resume.content;
  const { theme } = resume;
  const contacts = contactValues(header);

  return (
    <article className="h-full bg-white px-10 py-8" style={baseThemeStyle(theme)}>
      <header
        data-edit-header
        className="border-b-[3px] border-double pb-4 text-center"
        style={{ borderColor: theme.primaryColor }}
      >
        <h1 className="text-[2em] font-bold leading-tight break-words" style={{ fontFamily: serifHeading }}>
          {header.fullName}
        </h1>
        {header.role ? (
          <p className="mt-1 text-[1.05em] italic break-words" style={{ color: theme.secondaryColor }}>
            {header.role}
          </p>
        ) : null}
        {contacts.length > 0 ? <p className="mt-2 text-[0.82em] opacity-80 break-words">{contacts.join("  •  ")}</p> : null}
      </header>

      <div className={`mt-5 ${sectionGapClass(theme)}`}>
        {resume.content.sections.map((section) => (
          <section
            key={section.id}
            data-section-id={section.id}
            data-page-break={section.pageBreakBefore ? "true" : undefined}
          >
            <h2
              className="mb-2 border-b pb-0.5 text-[0.95em] font-bold uppercase tracking-[0.12em]"
              style={{ fontFamily: serifHeading, color: theme.primaryColor, borderColor: `${theme.primaryColor}80` }}
            >
              {section.title}
            </h2>
            <SectionItems section={section} datesRight skillStyle="inline" />
          </section>
        ))}
      </div>
    </article>
  );
};
