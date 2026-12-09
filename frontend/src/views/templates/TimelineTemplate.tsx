import type { ResumeDto, ResumeSection } from "@curriculo/shared";
import { SectionItems } from "./SectionItems";
import { baseThemeStyle, contactValues, sectionGapClass } from "./template-utils";

/** Secoes com datas viram linha do tempo; as demais ficam em texto corrido. */
const timelineTypes = new Set<ResumeSection["type"]>(["experience", "education", "projects", "certifications"]);

/** Marcador de cada item, centralizado sobre a linha vertical (a cor vem de --tl). */
const timelineItemClass =
  "relative before:absolute before:-left-[26px] before:top-[0.4em] before:h-2.5 before:w-2.5 before:rounded-full before:border-2 before:bg-white before:content-[''] before:[border-color:var(--tl)]";

/** Linha do tempo: experiencia e formacao numa linha vertical com marcadores. Uma coluna (ATS). */
export const TimelineTemplate = ({ resume }: { resume: ResumeDto }) => {
  const { header } = resume.content;
  const { theme } = resume;
  const contacts = contactValues(header);

  return (
    <article className="h-full bg-white" style={baseThemeStyle(theme)}>
      <header data-edit-header className="px-8 pb-5 pt-8">
        <h1 className="text-[2.1em] font-bold leading-tight break-words">{header.fullName}</h1>
        {header.role ? (
          <p className="mt-0.5 text-[1.05em] font-semibold break-words" style={{ color: theme.primaryColor }}>
            {header.role}
          </p>
        ) : null}
        {contacts.length > 0 ? <p className="mt-2 text-[0.82em] opacity-75 break-words">{contacts.join("  |  ")}</p> : null}
      </header>

      <div className={`px-8 pb-6 ${sectionGapClass(theme)}`}>
        {resume.content.sections.map((section) => {
          const onTimeline = timelineTypes.has(section.type);
          return (
            <section
              key={section.id}
              data-section-id={section.id}
              data-page-break={section.pageBreakBefore ? "true" : undefined}
            >
              <h2
                className="mb-2 flex items-center gap-2 text-[0.85em] font-bold uppercase tracking-[0.14em]"
                style={{ color: theme.secondaryColor }}
              >
                <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: theme.primaryColor }} />
                {section.title}
              </h2>
              {onTimeline ? (
                <div
                  className="ml-[4px] border-l-2 pl-5"
                  style={{ borderColor: `${theme.primaryColor}55`, ["--tl" as string]: theme.primaryColor }}
                >
                  <SectionItems section={section} itemClassName={timelineItemClass} gapClassName="space-y-3" />
                </div>
              ) : (
                <div className="pl-[1.1rem]">
                  <SectionItems section={section} />
                </div>
              )}
            </section>
          );
        })}
      </div>
    </article>
  );
};
