import type { ResumeDto } from "@curriculo/shared";
import { SectionItems } from "./SectionItems";
import { baseThemeStyle, contactValues, initialsOf, sectionGapClass } from "./template-utils";

/** Contemporaneo: faixa clara com monograma das iniciais (no lugar da foto) e titulos com barra. Uma coluna. */
export const ContemporaryTemplate = ({ resume }: { resume: ResumeDto }) => {
  const { header } = resume.content;
  const { theme } = resume;
  const contacts = contactValues(header);
  const initials = initialsOf(header.fullName);

  return (
    <article className="h-full bg-white" style={baseThemeStyle(theme)}>
      <header
        data-edit-header
        className="flex items-center gap-5 px-8 py-7"
        style={{ background: `${theme.primaryColor}14` }}
      >
        {initials ? (
          <div
            aria-hidden
            className="grid h-[3.6em] w-[3.6em] shrink-0 place-items-center rounded-full text-[1.3em] font-bold tracking-wide text-white"
            style={{ background: `linear-gradient(135deg, ${theme.primaryColor}, ${theme.secondaryColor})` }}
          >
            {initials}
          </div>
        ) : null}
        <div className="min-w-0">
          <h1 className="text-[1.9em] font-bold leading-tight break-words">{header.fullName}</h1>
          {header.role ? (
            <p className="font-semibold break-words" style={{ color: theme.secondaryColor }}>
              {header.role}
            </p>
          ) : null}
          {contacts.length > 0 ? <p className="mt-1.5 text-[0.8em] opacity-80 break-words">{contacts.join("  ·  ")}</p> : null}
        </div>
      </header>

      <div className={`px-8 py-6 ${sectionGapClass(theme)}`}>
        {resume.content.sections.map((section) => (
          <section
            key={section.id}
            data-section-id={section.id}
            data-page-break={section.pageBreakBefore ? "true" : undefined}
          >
            <h2 className="mb-2 text-[0.95em] font-bold" style={{ color: theme.primaryColor }}>
              {section.title}
              <span aria-hidden className="mt-1 block h-[3px] w-8 rounded-full" style={{ background: theme.secondaryColor }} />
            </h2>
            <SectionItems section={section} />
          </section>
        ))}
      </div>
    </article>
  );
};
