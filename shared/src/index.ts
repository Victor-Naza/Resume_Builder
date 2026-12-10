import { z } from "zod";

export const templateIds = [
  "minimal",
  "modern",
  "professional",
  "executive",
  "creative",
  "classic",
  "elegant",
  "compact",
  "timeline",
  "contemporary",
  "sidebar"
] as const;
export type TemplateId = (typeof templateIds)[number];

export const sectionTypes = [
  "summary",
  "experience",
  "education",
  "skills",
  "projects",
  "certifications",
  "languages",
  "custom"
] as const;

export type SectionType = (typeof sectionTypes)[number];

export const fontOptions = ["sourceSans", "merriweather", "montserrat"] as const;
export type FontOption = (typeof fontOptions)[number];

export const spacingOptions = ["compact", "comfortable"] as const;
export type SpacingOption = (typeof spacingOptions)[number];

export const pageFormatOptions = ["a4", "letter"] as const;
export type PageFormat = (typeof pageFormatOptions)[number];

/** Espaco livre no rodape de cada pagina e no topo das paginas seguintes. */
export const pageMarginOptions = ["narrow", "normal", "wide"] as const;
export type PageMargin = (typeof pageMarginOptions)[number];

export const CONTENT_SCALE_MIN = 0.75;
export const CONTENT_SCALE_MAX = 1.15;

export interface HeaderContent {
  fullName: string;
  role: string;
  email: string;
  phone: string;
  /** Texto exibido no curriculo. O editor monta a partir dos campos abaixo (formatLocation). */
  location: string;
  /** Rua e numero (opcional). */
  street: string;
  neighborhood: string;
  city: string;
  /** Sigla da UF. */
  state: string;
  /** Dados pessoais opcionais, comuns em curriculos brasileiros. */
  birthDate: string;
  nationality: string;
  /** Categoria da CNH (ex.: "B", "A e B"). */
  driverLicense: string;
  maritalStatus: string;
  website: string;
  linkedIn: string;
  github: string;
}

export interface SectionItem {
  id: string;
  fields: Record<string, string>;
}

export interface ResumeSection {
  id: string;
  type: SectionType;
  title: string;
  items: SectionItem[];
  pageBreakBefore?: boolean;
  layoutColumn?: "auto" | "left" | "right";
}

export interface ResumeContent {
  header: HeaderContent;
  sections: ResumeSection[];
}

export interface ResumeTheme {
  primaryColor: string;
  secondaryColor: string;
  textColor: string;
  font: FontOption;
  spacing: SpacingOption;
  fontSizeLevel: "normal" | "large";
  /** Opcionais: curriculos salvos antes destes campos usam os padroes (A4, normal, 100%). */
  pageFormat?: PageFormat;
  pageMargin?: PageMargin;
  /** Escala de todo o conteudo (1 = 100%); usada para caber em menos paginas. */
  contentScale?: number;
}

export interface ResumeVersionSnapshot {
  title: string;
  templateId: TemplateId;
  content: ResumeContent;
  theme: ResumeTheme;
}

export interface UserDto {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  updatedAt: string;
}

export interface ResumeDto {
  id: string;
  userId: string;
  title: string;
  templateId: TemplateId;
  content: ResumeContent;
  theme: ResumeTheme;
  createdAt: string;
  updatedAt: string;
  /** Preenchido quando esta na lixeira. */
  deletedAt?: string | null;
}

/** Dias que um curriculo fica na lixeira antes de ser apagado de vez. */
export const TRASH_RETENTION_DAYS = 30;

export interface ResumeVersionDto {
  id: string;
  resumeId: string;
  name: string;
  snapshot: ResumeVersionSnapshot;
  createdAt: string;
}

/** Link publico de um curriculo (so o dono ve). */
export interface ResumeShareDto {
  token: string;
  views: number;
  createdAt: string;
  passwordProtected: boolean;
}

/** bcrypt usa no maximo 72 bytes. */
export const sharePasswordSchema = z.object({
  password: z.string().min(6, "A senha precisa ter pelo menos 6 caracteres.").max(72, "Senha longa demais (máximo 72).")
});
export type SharePasswordInput = z.infer<typeof sharePasswordSchema>;

export const shareUnlockSchema = z.object({ password: z.string().min(1).max(200) });

export interface ShareAccessDto {
  /** Enviado no header X-Share-Access. */
  access: string;
  expiresInSeconds: number;
}

/** O que o link publico expoe: sem ids nem dados da conta. */
export interface PublicResumeDto {
  title: string;
  templateId: TemplateId;
  content: ResumeContent;
  theme: ResumeTheme;
  updatedAt: string;
}

/* ------------------------------------------- IA ------------------------------------------- */

export const llmProviderIds = ["gemini", "chatgpt"] as const;
export type LlmProviderId = (typeof llmProviderIds)[number];

export interface AiProviderDto {
  id: LlmProviderId;
  model: string;
  configured: boolean;
}

/** Resultado da importacao por IA: so uma proposta; nada e salvo ate o usuario aplicar. */
export interface AiImportResultDto {
  title: string;
  templateId: TemplateId;
  content: ResumeContent;
  theme: ResumeTheme;
}

export const rewriteKinds = ["summary", "experience", "project", "generic"] as const;
export type RewriteKind = (typeof rewriteKinds)[number];
export const rewriteGoals = ["improve", "shorten", "tailor"] as const;
export type RewriteGoal = (typeof rewriteGoals)[number];

export const aiRewriteSchema = z.object({
  text: z.string().trim().min(1).max(4000),
  kind: z.enum(rewriteKinds),
  goal: z.enum(rewriteGoals),
  /** Contexto do item (ex.: cargo e empresa) para a IA entender o texto. */
  context: z.string().max(300).optional(),
  jobDescription: z.string().max(8000).optional(),
  llmProvider: z.enum(llmProviderIds).optional(),
  llmModel: z.string().max(80).optional()
});
export type AiRewriteInput = z.infer<typeof aiRewriteSchema>;

export interface AiRewriteResultDto {
  text: string;
  /** Alertas da verificacao automatica (ex.: numeros que nao estavam no original). */
  warnings: string[];
}

export interface TokensDto {
  accessToken: string;
  refreshToken: string;
}

export const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6)
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6)
});

export const forgotPasswordSchema = z.object({
  email: z.string().email()
});

export const resetPasswordSchema = z.object({
  token: z.string().min(10),
  newPassword: z.string().min(6)
});

export const headerContentSchema = z.object({
  fullName: z.string().default(""),
  role: z.string().default(""),
  email: z.string().default(""),
  phone: z.string().default(""),
  location: z.string().default(""),
  street: z.string().default(""),
  neighborhood: z.string().default(""),
  city: z.string().default(""),
  state: z.string().default(""),
  birthDate: z.string().default(""),
  nationality: z.string().default(""),
  driverLicense: z.string().default(""),
  maritalStatus: z.string().default(""),
  website: z.string().default(""),
  linkedIn: z.string().default(""),
  github: z.string().default("")
});

export const sectionItemSchema = z.object({
  id: z.string(),
  fields: z.record(z.string(), z.string())
});

export const resumeSectionSchema = z.object({
  id: z.string(),
  type: z.enum(sectionTypes),
  title: z.string().min(1),
  items: z.array(sectionItemSchema),
  pageBreakBefore: z.boolean().optional(),
  layoutColumn: z.enum(["auto", "left", "right"]).optional()
});

export const resumeContentSchema = z.object({
  header: headerContentSchema,
  sections: z.array(resumeSectionSchema)
});

export const resumeThemeSchema = z.object({
  primaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  secondaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  textColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  font: z.enum(fontOptions),
  spacing: z.enum(spacingOptions),
  fontSizeLevel: z.enum(["normal", "large"]),
  pageFormat: z.enum(pageFormatOptions).optional(),
  pageMargin: z.enum(pageMarginOptions).optional(),
  contentScale: z.number().min(CONTENT_SCALE_MIN).max(CONTENT_SCALE_MAX).optional()
});

export const createResumeSchema = z.object({
  title: z.string().min(2),
  templateId: z.enum(templateIds)
});

export const updateResumeSchema = z.object({
  title: z.string().min(2).optional(),
  templateId: z.enum(templateIds).optional(),
  content: resumeContentSchema.optional(),
  theme: resumeThemeSchema.optional()
});

export const createVersionSchema = z.object({
  name: z.string().min(2)
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type CreateResumeInput = z.infer<typeof createResumeSchema>;
export type UpdateResumeInput = z.infer<typeof updateResumeSchema>;
export type CreateVersionInput = z.infer<typeof createVersionSchema>;

export const defaultTheme: ResumeTheme = {
  primaryColor: "#0A66C2",
  secondaryColor: "#1A3A5F",
  textColor: "#1C1E21",
  font: "sourceSans",
  spacing: "comfortable",
  fontSizeLevel: "normal",
  pageFormat: "a4",
  pageMargin: "normal",
  contentScale: 1
};

const makeItem = (fields: Record<string, string>): SectionItem => ({
  id: crypto.randomUUID(),
  fields
});

export const buildDefaultResumeContent = (): ResumeContent => ({
  header: {
    fullName: "Nome Completo",
    role: "Cargo desejado",
    email: "email@exemplo.com",
    phone: "(11) 99999-9999",
    location: "Cidade, Estado",
    street: "",
    neighborhood: "",
    city: "",
    state: "",
    birthDate: "",
    nationality: "",
    driverLicense: "",
    maritalStatus: "",
    website: "",
    linkedIn: "linkedin.com/in/seuperfil",
    github: "github.com/seuusuario"
  },
  sections: [
    {
      id: crypto.randomUUID(),
      type: "summary",
      title: "Resumo",
      items: [
        makeItem({
          text: "Profissional com foco em resultados, colaboração e melhoria contínua."
        })
      ]
    },
    {
      id: crypto.randomUUID(),
      type: "experience",
      title: "Experiência",
      items: [
        makeItem({
          role: "Desenvolvedor Full Stack",
          company: "Empresa Exemplo",
          startDate: "2022-01",
          endDate: "Atual",
          location: "Remoto",
          description: "Atuação em APIs, frontend React e automações internas."
        })
      ]
    },
    {
      id: crypto.randomUUID(),
      type: "education",
      title: "Educação",
      items: [
        makeItem({
          degree: "Bacharelado em Ciência da Computação",
          institution: "Universidade Exemplo",
          startDate: "2018",
          endDate: "2021",
          description: "Foco em engenharia de software e estruturas de dados."
        })
      ]
    },
    {
      id: crypto.randomUUID(),
      type: "skills",
      title: "Habilidades",
      items: [
        makeItem({
          name: "TypeScript, React, Node.js, PostgreSQL"
        })
      ]
    },
    {
      id: crypto.randomUUID(),
      type: "projects",
      title: "Projetos",
      items: [
        makeItem({
          name: "Gerador de Currículos",
          link: "https://github.com/exemplo",
          description: "Aplicação web com exportação em PDF."
        })
      ]
    },
    {
      id: crypto.randomUUID(),
      type: "certifications",
      title: "Certificações",
      items: [
        makeItem({
          name: "AWS Cloud Practitioner",
          issuer: "Amazon",
          year: "2024"
        })
      ]
    },
    {
      id: crypto.randomUUID(),
      type: "languages",
      title: "Idiomas",
      items: [
        makeItem({
          language: "Português",
          level: "Nativo"
        }),
        makeItem({
          language: "Inglês",
          level: "Avançado"
        })
      ]
    }
  ]
});

export const normalizeSectionTitle = (type: SectionType): string => {
  switch (type) {
    case "summary":
      return "Resumo";
    case "experience":
      return "Experiência";
    case "education":
      return "Educação";
    case "skills":
      return "Habilidades";
    case "projects":
      return "Projetos";
    case "certifications":
      return "Certificações";
    case "languages":
      return "Idiomas";
    case "custom":
      return "Nova seção";
    default:
      return "Seção";
  }
};






/* -------------------------------------------------------------------------------------------------
 * Texto linear do curriculo: a ordem de leitura logica (cabecalho e secoes na ordem do editor).
 * Usado na checagem ATS, na comparacao com a vaga e na exportacao DOCX.
 * ---------------------------------------------------------------------------------------------- */

export interface ResumeTextItem {
  heading: string;
  meta: string;
  body: string;
}

export interface ResumeTextSection {
  id: string;
  type: SectionType;
  title: string;
  items: ResumeTextItem[];
}

const fieldOf = (item: SectionItem, key: string): string => item.fields[key]?.trim() ?? "";
const joinFilled = (values: string[], separator: string): string => values.filter(Boolean).join(separator);

export const sectionItemToText = (type: SectionType, item: SectionItem): ResumeTextItem => {
  const period = joinFilled([fieldOf(item, "startDate"), fieldOf(item, "endDate")], " - ");

  switch (type) {
    case "summary":
      return { heading: "", meta: "", body: fieldOf(item, "text") };
    case "experience":
      return {
        heading: joinFilled([fieldOf(item, "role"), fieldOf(item, "company")], " - "),
        meta: joinFilled([period, fieldOf(item, "location")], " | "),
        body: fieldOf(item, "description")
      };
    case "education":
      return {
        heading: fieldOf(item, "degree"),
        meta: joinFilled([fieldOf(item, "institution"), period], " | "),
        body: fieldOf(item, "description")
      };
    case "skills":
      return { heading: "", meta: "", body: fieldOf(item, "name") };
    case "projects":
      return { heading: fieldOf(item, "name"), meta: fieldOf(item, "link"), body: fieldOf(item, "description") };
    case "certifications":
      return { heading: fieldOf(item, "name"), meta: joinFilled([fieldOf(item, "issuer"), fieldOf(item, "year")], " - "), body: "" };
    case "languages":
      return { heading: "", meta: "", body: joinFilled([fieldOf(item, "language"), fieldOf(item, "level")], ": ") };
    default:
      return {
        heading: "",
        meta: "",
        body: Object.entries(item.fields)
          .filter(([, value]) => value.trim())
          .map(([key, value]) => `${key}: ${value.trim()}`)
          .join("\n")
      };
  }
};

export const resumeToSections = (content: ResumeContent): ResumeTextSection[] =>
  content.sections.map((section) => ({
    id: section.id,
    type: section.type,
    title: section.title.trim(),
    items: section.items
      .map((item) => sectionItemToText(section.type, item))
      .filter((item) => item.heading || item.meta || item.body)
  }));

/* ------------------------------ endereco ------------------------------ */

export type LocationParts = Pick<HeaderContent, "street" | "neighborhood" | "city" | "state">;

export const brazilianStates = [
  ["AC", "Acre"], ["AL", "Alagoas"], ["AP", "Amapá"], ["AM", "Amazonas"], ["BA", "Bahia"], ["CE", "Ceará"],
  ["DF", "Distrito Federal"], ["ES", "Espírito Santo"], ["GO", "Goiás"], ["MA", "Maranhão"], ["MT", "Mato Grosso"],
  ["MS", "Mato Grosso do Sul"], ["MG", "Minas Gerais"], ["PA", "Pará"], ["PB", "Paraíba"], ["PR", "Paraná"],
  ["PE", "Pernambuco"], ["PI", "Piauí"], ["RJ", "Rio de Janeiro"], ["RN", "Rio Grande do Norte"],
  ["RS", "Rio Grande do Sul"], ["RO", "Rondônia"], ["RR", "Roraima"], ["SC", "Santa Catarina"], ["SP", "São Paulo"],
  ["SE", "Sergipe"], ["TO", "Tocantins"]
] as const;

const plain = (value: string): string =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

/** "CE", "ce" ou "Ceará" -> "CE"; o que nao for estado -> "". */
export const toStateCode = (value: string): string => {
  const text = plain(value);
  const match = brazilianStates.find(([code, name]) => plain(code) === text || plain(name) === text);
  return match ? match[0] : "";
};

/** "Rua X, 120 - Centro, Fortaleza - CE". Ordem e separadores usuais de endereco no Brasil. */
export const formatLocation = (parts: LocationParts): string => {
  const clean = (value: string) => value.trim();
  return joinFilled(
    [
      joinFilled([clean(parts.street), clean(parts.neighborhood)], " - "),
      joinFilled([clean(parts.city), clean(parts.state)], " - ")
    ],
    ", "
  );
};

const STREET_PATTERN = /^(rua|r\.|avenida|av\.?|travessa|tv\.?|alameda|al\.|estrada|rodovia|rod\.|pra[çc]a|largo|servid[ãa]o|beco|quadra|qd\.?)\s/i;
const NUMBER_PATTERN = /^(n[º°o.]?\s*)?\d+[a-z]?(\s|$)/i;

/**
 * Separa um endereco digitado em um campo so ("Rua X, 120 - Bairro Centro, Fortaleza/CE").
 * Melhor esforco: o que nao der para reconhecer fica inteiro em cidade, sem perder texto.
 */
export const parseLocation = (text: string): LocationParts => {
  const parts: LocationParts = { street: "", neighborhood: "", city: "", state: "" };
  const segments = text
    .split(/\s*[,/]\s*|\s+[-–—]\s+/)
    .map((segment) => segment.trim())
    .filter(Boolean);

  // Sozinho, "São Paulo" e cidade; so a sigla ("SP") vira estado.
  const last = segments.at(-1) ?? "";
  const state = segments.length > 1 || last.length === 2 ? toStateCode(last) : "";
  if (state) {
    parts.state = state;
    segments.pop();
  }

  const rest: string[] = [];
  for (let index = 0; index < segments.length; index += 1) {
    const segment = segments[index];
    const neighborhood = /^bairro:?\s+(.+)/i.exec(segment);
    if (neighborhood) {
      parts.neighborhood = neighborhood[1];
    } else if (STREET_PATTERN.test(segment)) {
      let street = segment;
      while (index + 1 < segments.length && NUMBER_PATTERN.test(segments[index + 1])) {
        index += 1;
        street += `, ${segments[index]}`;
      }
      parts.street = joinFilled([parts.street, street], ", ");
    } else {
      rest.push(segment);
    }
  }

  if (!parts.state && !parts.street && !parts.neighborhood) {
    return { ...parts, city: text.trim() };
  }

  parts.city = rest.pop() ?? "";
  if (rest.length && !parts.neighborhood) {
    parts.neighborhood = rest.pop() ?? "";
  }
  parts.street = joinFilled([parts.street, ...rest], ", ");
  return parts;
};

/** Campos do endereco para editar: os salvos, se ainda batem com o texto exibido; senao, separa o texto. */
export const locationPartsOf = (header: HeaderContent): LocationParts => {
  const saved: LocationParts = {
    street: header.street ?? "",
    neighborhood: header.neighborhood ?? "",
    city: header.city ?? "",
    state: header.state ?? ""
  };
  return formatLocation(saved) === header.location.trim() ? saved : parseLocation(header.location);
};

/** Dados pessoais preenchidos, com rotulo quando o valor sozinho fica ambiguo ("B" -> "CNH B"). */
export const personalDetails = (header: HeaderContent): Array<{ key: "birthDate" | "nationality" | "driverLicense" | "maritalStatus"; label: string; value: string; text: string }> => {
  // Data digitada so com numeros ("22102006") aparece como 22/10/2006.
  const rawBirthDate = (header.birthDate ?? "").trim();
  const birthDate = /^\d{8}$/.test(rawBirthDate) ? `${rawBirthDate.slice(0, 2)}/${rawBirthDate.slice(2, 4)}/${rawBirthDate.slice(4)}` : rawBirthDate;
  const nationality = (header.nationality ?? "").trim();
  const driverLicense = (header.driverLicense ?? "").trim();
  const maritalStatus = (header.maritalStatus ?? "").trim();
  const details = [
    { key: "birthDate" as const, label: "Data de nascimento", value: birthDate, text: `Nascimento: ${birthDate}` },
    { key: "nationality" as const, label: "Nacionalidade", value: nationality, text: nationality },
    { key: "driverLicense" as const, label: "CNH", value: driverLicense, text: /cnh/i.test(driverLicense) ? driverLicense : `CNH ${driverLicense}` },
    { key: "maritalStatus" as const, label: "Estado civil", value: maritalStatus, text: maritalStatus }
  ];
  return details.filter((detail) => detail.value);
};

export const headerContactLine = (header: HeaderContent): string =>
  joinFilled(
    [header.email, header.phone, header.location, ...personalDetails(header).map((detail) => detail.text), header.website, header.linkedIn, header.github].map((value) => value.trim()),
    " | "
  );

export const resumeToPlainText = (content: ResumeContent): string => {
  const lines: string[] = [content.header.fullName.trim(), content.header.role.trim(), headerContactLine(content.header)].filter(Boolean);

  for (const section of resumeToSections(content)) {
    if (!section.items.length) {
      continue;
    }

    lines.push("", section.title.toUpperCase());
    for (const item of section.items) {
      lines.push(...[item.heading, item.meta, item.body].filter(Boolean));
    }
  }

  return lines
    .filter((line, index, all) => line || all[index - 1])
    .join("\n")
    .trim();
};
