import {
  AcademicCapIcon,
  BriefcaseIcon,
  CakeIcon,
  CheckBadgeIcon,
  CodeBracketIcon,
  DocumentTextIcon,
  EnvelopeIcon,
  FlagIcon,
  GlobeAltIcon,
  HeartIcon,
  IdentificationIcon,
  LanguageIcon,
  LinkIcon,
  ListBulletIcon,
  MapPinIcon,
  PhoneIcon,
  Squares2X2Icon,
  WrenchScrewdriverIcon
} from "@heroicons/react/20/solid";
import { personalDetails, type HeaderContent, type ResumeDto, type ResumeSection, type SectionType } from "@curriculo/shared";
import type { ComponentType, SVGProps } from "react";
import { SectionItems, SquareBullet } from "./SectionItems";
import { baseThemeStyle } from "./template-utils";

type Icon = ComponentType<SVGProps<SVGSVGElement>>;

const sectionIcons: Record<SectionType, Icon> = {
  summary: DocumentTextIcon,
  experience: BriefcaseIcon,
  education: AcademicCapIcon,
  skills: WrenchScrewdriverIcon,
  projects: ListBulletIcon,
  certifications: CheckBadgeIcon,
  languages: LanguageIcon,
  custom: Squares2X2Icon
};

const personalIcons: Record<ReturnType<typeof personalDetails>[number]["key"], Icon> = {
  birthDate: CakeIcon,
  nationality: FlagIcon,
  driverLicense: IdentificationIcon,
  maritalStatus: HeartIcon
};

/** Contatos da coluna lateral: um por linha, cada um com seu icone. */
const contactRows = (header: HeaderContent): Array<{ icon: Icon; label: string; value: string }> =>
  [
    { icon: MapPinIcon, label: "Endereço", value: header.location },
    { icon: PhoneIcon, label: "Telefone", value: header.phone },
    { icon: EnvelopeIcon, label: "E-mail", value: header.email },
    ...personalDetails(header).map((detail) => ({
      icon: personalIcons[detail.key],
      label: detail.label,
      value: detail.key === "driverLicense" ? detail.text : detail.value
    })),
    { icon: LinkIcon, label: "LinkedIn", value: header.linkedIn },
    { icon: GlobeAltIcon, label: "Site", value: header.website },
    { icon: CodeBracketIcon, label: "GitHub", value: header.github }
  ].filter((row) => row.value.trim());

/** Por padrao so o resumo vai para a coluna lateral; "Coluna" na secao muda isso. */
const isLeft = (section: ResumeSection): boolean =>
  section.layoutColumn === "left" || (section.layoutColumn !== "right" && section.type === "summary");

const SideHeading = ({ children }: { children: React.ReactNode }) => (
  <h2 className="text-[1.15em] font-bold uppercase tracking-[0.04em]">{children}</h2>
);

/** Resumo na lateral: cada linha vira um topico. */
const SidebarSection = ({ section }: { section: ResumeSection }) => {
  if (section.type !== "summary") {
    return <SectionItems section={section} sidebar />;
  }

  return (
    <div className="space-y-1.5">
      {section.items.map((item) => {
        const lines = (item.fields.text ?? "")
          .split("\n")
          .map((line) => line.replace(/^\s*[•\-*–▪■]\s*/, "").trim())
          .filter(Boolean);
        return (
          <article key={item.id} data-pdf-item className="space-y-1.5">
            {lines.map((line, index) => (
              <p key={index} className="flex gap-2 break-words">
                <SquareBullet />
                <span className="min-w-0">{line}</span>
              </p>
            ))}
          </article>
        );
      })}
    </div>
  );
};

// Linha vertical e marcadores ficam a 0.68em da borda da secao (centro da linha de 2px).
const itemMarkerClass =
  "relative before:absolute before:-left-[1.85em] before:top-[0.42em] before:h-[0.45em] before:w-[0.45em] before:bg-[var(--rail)]";

export const SidebarTemplate = ({ resume }: { resume: ResumeDto }) => {
  const { header, sections } = resume.content;
  const sideColor = resume.theme.secondaryColor;
  const railColor = resume.theme.textColor;
  const leftSections = sections.filter(isLeft);
  const mainSections = sections.filter((section) => !isLeft(section));
  const contacts = contactRows(header);

  return (
    <article
      className="grid h-full grid-cols-[34%_66%] bg-white"
      style={{ ...baseThemeStyle(resume.theme), ["--rail" as string]: railColor }}
    >
      <aside className="px-[1.7em] pb-8 pt-[2.6em] text-white" style={{ backgroundColor: sideColor }}>
        {contacts.length > 0 ? (
          <div data-edit-header>
            <SideHeading>Contato</SideHeading>
            <ul className="mt-[0.9em] space-y-[0.7em] text-[0.88em]">
              {contacts.map((row) => (
                <li key={row.label} className="flex items-start gap-[0.75em]">
                  <row.icon className="mt-[0.15em] h-[1.1em] w-[1.1em] shrink-0" aria-label={row.label} />
                  <span className="min-w-0 [overflow-wrap:anywhere]">{row.value}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {leftSections.map((section) => (
          <section
            key={section.id}
            data-section-id={section.id}
            data-page-break={section.pageBreakBefore ? "true" : undefined}
            className="mt-[1.5em] border-t border-white/70 pt-[1.1em] text-[0.92em]"
          >
            <SideHeading>{section.title}</SideHeading>
            <div className="mt-[0.7em]">
              <SidebarSection section={section} />
            </div>
          </section>
        ))}
      </aside>

      <div className="px-[2.2em] pb-8 pt-[2.4em]">
        <div data-edit-header>
          <h1
            className="text-[2.55em] font-bold uppercase leading-[1.08] tracking-[0.01em] break-words"
            style={{ color: sideColor }}
          >
            {header.fullName}
          </h1>
          {header.role ? (
            <p className="mt-[0.4em] text-[1.05em] font-semibold uppercase tracking-[0.12em] opacity-70 break-words">
              {header.role}
            </p>
          ) : null}
        </div>

        <div className="mt-[1.8em]">
          {mainSections.map((section) => {
            const SectionIcon = sectionIcons[section.type];
            const markEachItem = section.type === "experience" || section.type === "education";
            return (
              <section
                key={section.id}
                data-section-id={section.id}
                data-page-break={section.pageBreakBefore ? "true" : undefined}
                className="relative pb-[1.5em] pl-[2.3em] before:absolute before:bottom-0 before:left-[0.62em] before:top-[1.2em] before:w-[2px] before:bg-[var(--rail)] last:pb-[0.4em]"
              >
                <span
                  aria-hidden
                  className="absolute left-0 top-[0.05em] flex h-[1.35em] w-[1.35em] items-center justify-center text-white"
                  style={{ backgroundColor: railColor }}
                >
                  <SectionIcon className="h-[0.85em] w-[0.85em]" />
                </span>
                <h2 className="text-[1.25em] font-bold uppercase leading-[1.1] tracking-[0.03em]" style={{ color: sideColor }}>
                  {section.title}
                </h2>
                <div className={markEachItem ? "mt-[0.8em]" : `mt-[0.8em] ${itemMarkerClass}`}>
                  <SectionItems
                    section={section}
                    skillStyle="list"
                    descriptionBullets
                    itemClassName={markEachItem ? itemMarkerClass : undefined}
                    gapClassName="space-y-[0.9em]"
                  />
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </article>
  );
};
