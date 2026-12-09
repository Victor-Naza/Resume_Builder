import {
  sectionItemToText,
  type AiImportResultDto,
  type HeaderContent,
  type ResumeDto,
  type ResumeSection
} from "@curriculo/shared";

/**
 * Compara a proposta da IA com o curriculo atual e aplica so as partes que o usuario aceitar.
 * Aplicar nunca apaga: secoes do curriculo que nao vieram no arquivo continuam como estao.
 */

/** Campos comparados na importacao. Rua, bairro, cidade e UF vem do texto de "location". */
type HeaderDisplayField = Exclude<keyof HeaderContent, "street" | "neighborhood" | "city" | "state">;

export const headerFieldLabels: Record<HeaderDisplayField, string> = {
  fullName: "Nome",
  role: "Cargo",
  email: "E-mail",
  phone: "Telefone",
  location: "Localização",
  birthDate: "Nascimento",
  nationality: "Nacionalidade",
  driverLicense: "CNH",
  maritalStatus: "Estado civil",
  website: "Site",
  linkedIn: "LinkedIn",
  github: "GitHub"
};

export interface HeaderFieldChange {
  field: HeaderDisplayField;
  before: string;
  after: string;
}

export interface SectionChange {
  /** Secao proposta pela IA. */
  incoming: ResumeSection;
  /** Secao correspondente no curriculo (mesmo tipo; para "custom", mesmo titulo). */
  current: ResumeSection | null;
  status: "new" | "changed" | "same";
  added: string[];
  removed: string[];
}

export interface ImportDiff {
  header: HeaderFieldChange[];
  sections: SectionChange[];
  /** Secoes atuais que o arquivo nao trouxe (serao mantidas). */
  untouched: ResumeSection[];
  designChanged: boolean;
}

export interface ImportSelection {
  header: boolean;
  /** Ids das secoes propostas (incoming.id) que serao aplicadas. */
  sections: Set<string>;
  design: boolean;
}

const normalize = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

/** Rotulo curto de um item, usado para listar o que entra e o que sai. */
const itemLabel = (section: ResumeSection, index: number): string => {
  const text = sectionItemToText(section.type, section.items[index]);
  const label = text.heading || text.body || text.meta;
  return label.length > 70 ? `${label.slice(0, 70)}…` : label;
};

const itemKeys = (section: ResumeSection) =>
  section.items.map((_, index) => itemLabel(section, index)).filter(Boolean);

const itemsSignature = (section: ResumeSection) =>
  normalize(section.items.map((item) => JSON.stringify(sectionItemToText(section.type, item))).join("|"));

export const diffImport = (current: ResumeDto, incoming: AiImportResultDto): ImportDiff => {
  const header = (Object.keys(headerFieldLabels) as HeaderDisplayField[])
    .map((field) => ({ field, before: current.content.header[field] ?? "", after: incoming.content.header[field] ?? "" }))
    .filter((change) => change.after.trim() && normalize(change.after) !== normalize(change.before));

  const used = new Set<string>();
  const sections = incoming.content.sections.map((section): SectionChange => {
    const match =
      current.content.sections.find(
        (candidate) =>
          !used.has(candidate.id) &&
          candidate.type === section.type &&
          (section.type !== "custom" || normalize(candidate.title) === normalize(section.title))
      ) ?? null;

    if (match) {
      used.add(match.id);
    }

    if (!match) {
      return { incoming: section, current: null, status: "new", added: itemKeys(section), removed: [] };
    }

    const before = itemKeys(match);
    const after = itemKeys(section);
    const beforeSet = new Set(before.map(normalize));
    const afterSet = new Set(after.map(normalize));
    const same = itemsSignature(match) === itemsSignature(section);

    return {
      incoming: section,
      current: match,
      status: same ? "same" : "changed",
      added: after.filter((label) => !beforeSet.has(normalize(label))),
      removed: before.filter((label) => !afterSet.has(normalize(label)))
    };
  });

  return {
    header,
    sections,
    untouched: current.content.sections.filter((section) => !used.has(section.id)),
    designChanged:
      incoming.templateId !== current.templateId ||
      JSON.stringify({ ...current.theme, ...incoming.theme }) !== JSON.stringify(current.theme)
  };
};

export const defaultSelection = (diff: ImportDiff): ImportSelection => ({
  header: diff.header.length > 0,
  sections: new Set(diff.sections.filter((change) => change.status !== "same").map((change) => change.incoming.id)),
  design: false
});

export const applyImport = (current: ResumeDto, diff: ImportDiff, incoming: AiImportResultDto, selection: ImportSelection): ResumeDto => {
  const header = { ...current.content.header };
  if (selection.header) {
    for (const change of diff.header) {
      header[change.field] = change.after;
    }
  }

  // Secoes alteradas trocam os itens no mesmo lugar; secoes novas entram no fim.
  const replacements = new Map<string, ResumeSection>();
  const appended: ResumeSection[] = [];
  for (const change of diff.sections) {
    if (!selection.sections.has(change.incoming.id)) {
      continue;
    }
    if (change.current) {
      replacements.set(change.current.id, { ...change.current, title: change.incoming.title || change.current.title, items: change.incoming.items });
    } else {
      appended.push({ ...change.incoming, id: crypto.randomUUID() });
    }
  }

  return {
    ...current,
    templateId: selection.design ? incoming.templateId : current.templateId,
    // Formato de pagina/margens/escala sao do usuario: a IA so propoe cores e tipografia.
    theme: selection.design
      ? { ...current.theme, ...incoming.theme, pageFormat: current.theme.pageFormat, pageMargin: current.theme.pageMargin, contentScale: current.theme.contentScale }
      : current.theme,
    content: {
      header,
      sections: [...current.content.sections.map((section) => replacements.get(section.id) ?? section), ...appended]
    }
  };
};

export const countSelected = (diff: ImportDiff, selection: ImportSelection) =>
  (selection.header ? 1 : 0) + selection.sections.size + (selection.design && diff.designChanged ? 1 : 0);
