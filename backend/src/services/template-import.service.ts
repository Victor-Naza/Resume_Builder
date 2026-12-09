import { randomUUID } from "node:crypto";
import {
  defaultTheme,
  fontOptions,
  spacingOptions,
  templateIds,
  type HeaderContent,
  type ResumeContent,
  type ResumeSection,
  type ResumeTheme,
  type SectionType,
  type TemplateId
} from "@curriculo/shared";
import { z } from "zod";
import { env } from "../lib/env.js";
import { HttpError } from "../lib/errors.js";

const MAX_FILE_SIZE_BYTES = 8 * 1024 * 1024;
const MAX_TEXT_FILE_CHARS = 18_000;
const MAX_SECTIONS = 10;
const MAX_ITEMS_PER_SECTION = 12;
const MAX_FIELD_LENGTH = 400;
const MAX_LONG_TEXT_LENGTH = 2000;
const REQUEST_TIMEOUT_MS = 90_000;

export const llmProviders = ["gemini", "chatgpt"] as const;
export type LlmProvider = (typeof llmProviders)[number];

const promptOutputShape = `{
  "title": "string",
  "templateId": "${templateIds.join("|")}",
  "theme": {
    "primaryColor": "#RRGGBB",
    "secondaryColor": "#RRGGBB",
    "textColor": "#RRGGBB",
    "font": "sourceSans|merriweather|montserrat",
    "spacing": "compact|comfortable",
    "fontSizeLevel": "normal|large"
  },
  "header": {
    "fullName": "string",
    "role": "string",
    "email": "string",
    "phone": "string",
    "location": "string",
    "birthDate": "string",
    "nationality": "string",
    "driverLicense": "string",
    "maritalStatus": "string",
    "website": "string",
    "linkedIn": "string",
    "github": "string"
  },
  "sections": [
    {
      "type": "summary|experience|education|skills|projects|certifications|languages|custom",
      "title": "string",
      "items": [
        { "text": "..." },
        {
          "role": "...",
          "company": "...",
          "startDate": "...",
          "endDate": "...",
          "location": "...",
          "description": "..."
        },
        {
          "degree": "...",
          "institution": "...",
          "startDate": "...",
          "endDate": "...",
          "description": "..."
        },
        { "name": "..." },
        { "name": "...", "link": "...", "description": "..." },
        { "name": "...", "issuer": "...", "year": "..." },
        { "language": "...", "level": "..." },
        { "campo_livre": "valor livre" }
      ]
    }
  ]
}`;

const systemPrompt = `
Voce analisa modelos de curriculo (imagem ou arquivo) e converte para JSON estruturado.
Responda somente com JSON valido, sem markdown, sem explicacoes.

Regras:
- Preserve o formato visual o mais fiel possivel: template, ordem das secoes e titulos das secoes.
- Inferir densidade visual: use theme.spacing "compact" para layout adensado e "comfortable" para layout arejado.
- Extraia texto fiel do modelo quando possivel.
- Nao invente experiencias detalhadas; se faltar dado, use string vazia.
- Nao resuma nem reescreva em excesso: mantenha o texto original sempre que legivel.
- Sempre inclua header e sections.
- Preencha contatos principais no header.
- Data de nascimento, nacionalidade, CNH (so a categoria, ex.: "A e B") e estado civil vao no header (birthDate, nationality, driverLicense, maritalStatus), nao em secao.
- So crie secao de contato se houver outros dados que nao cabem no header.
- Para cada section.type, use estes campos:
  - summary: text
  - experience: role, company, startDate, endDate, location, description
  - education: degree, institution, startDate, endDate, description
  - skills: name
  - projects: name, link, description
  - certifications: name, issuer, year
  - languages: language, level
  - custom: pares chave/valor livres

Formato de saida obrigatorio:
${promptOutputShape}
`.trim();

const aiDraftSchema = z
  .object({
    title: z.string().optional(),
    templateId: z.string().optional(),
    theme: z.record(z.string(), z.unknown()).optional(),
    header: z.record(z.string(), z.unknown()).optional(),
    sections: z.array(z.unknown()).optional(),
    content: z.record(z.string(), z.unknown()).optional()
  })
  .passthrough();

const sectionFieldMap: Record<Exclude<SectionType, "custom">, string[]> = {
  summary: ["text"],
  experience: ["role", "company", "startDate", "endDate", "location", "description"],
  education: ["degree", "institution", "startDate", "endDate", "description"],
  skills: ["name"],
  projects: ["name", "link", "description"],
  certifications: ["name", "issuer", "year"],
  languages: ["language", "level"]
};

const defaultSectionTitleMap: Record<SectionType, string> = {
  summary: "Resumo",
  experience: "Experiencia",
  education: "Educacao",
  skills: "Habilidades",
  projects: "Projetos",
  certifications: "Certificacoes",
  languages: "Idiomas",
  custom: "Nova secao"
};

interface NormalizedSectionItem {
  id: string;
  fields: Record<string, string>;
}

const fieldAliasMap: Record<string, string[]> = {
  text: ["text", "summary", "resumo", "descricao", "description"],
  role: ["role", "cargo", "position", "titulo"],
  company: ["company", "empresa", "organization", "organizacao"],
  startDate: ["startDate", "start", "inicio", "from", "de"],
  endDate: ["endDate", "end", "fim", "to", "ate"],
  location: ["location", "local", "cidade"],
  description: ["description", "descricao", "details", "detalhes"],
  degree: ["degree", "curso", "titulo", "formacao"],
  institution: ["institution", "instituicao", "school", "universidade"],
  name: ["name", "nome", "skill", "habilidade", "tecnologia"],
  link: ["link", "url", "website", "site"],
  issuer: ["issuer", "emissor", "org", "organization", "instituicao"],
  year: ["year", "ano"],
  language: ["language", "idioma"],
  level: ["level", "nivel", "proficiency", "fluency"]
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const stripDiacritics = (value: string): string =>
  value.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

const normalizeToken = (value: string): string =>
  stripDiacritics(value)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

const toSafeText = (
  value: unknown,
  maxLength = MAX_FIELD_LENGTH,
  preserveLineBreaks = false
): string => {
  if (typeof value !== "string") {
    return "";
  }

  const normalized = preserveLineBreaks
    ? value
        .replace(/\r\n/g, "\n")
        .split("\n")
        .map((line) => line.replace(/[ \t]+/g, " ").trim())
        .filter(Boolean)
        .join("\n")
    : value.replace(/\s+/g, " ").trim();

  if (!normalized) {
    return "";
  }

  return normalized.slice(0, maxLength);
};

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

const normalizeHexColor = (value: unknown, fallback: string): string => {
  if (typeof value !== "string") {
    return fallback;
  }

  const token = value.trim();
  if (!token) {
    return fallback;
  }

  const expanded = token.startsWith("#") ? token : `#${token}`;
  if (/^#[0-9A-Fa-f]{6}$/.test(expanded)) {
    return expanded.toUpperCase();
  }

  if (/^#[0-9A-Fa-f]{3}$/.test(expanded)) {
    const r = expanded[1];
    const g = expanded[2];
    const b = expanded[3];
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }

  return fallback;
};

const normalizeTemplateId = (value: unknown, fallback: TemplateId): TemplateId => {
  if (typeof value !== "string") {
    return fallback;
  }

  const token = value.trim() as TemplateId;
  return templateIds.includes(token) ? token : fallback;
};

const normalizeModelName = (value: unknown, fallback: string): string => {
  const candidate = toSafeText(value, 120);
  return candidate || fallback;
};

const normalizeProvider = (value: unknown): LlmProvider => {
  if (typeof value !== "string") {
    return "gemini";
  }

  const provider = value.trim().toLowerCase();

  if (provider === "chatgpt" || provider === "openai") {
    return "chatgpt";
  }

  if (provider === "gemini") {
    return "gemini";
  }

  throw new HttpError(400, "Provedor de IA invalido.");
};

interface ResolvedLlmSelection {
  provider: LlmProvider;
  model: string;
  apiKey: string;
}

const normalizeSectionType = (value: unknown): SectionType => {
  if (typeof value !== "string") {
    return "custom";
  }

  const token = normalizeToken(value);

  if (token.includes("summary") || token.includes("resumo") || token.includes("perfil")) {
    return "summary";
  }

  if (
    token.includes("experience") ||
    token.includes("experiencia") ||
    token.includes("work") ||
    token.includes("career")
  ) {
    return "experience";
  }

  if (
    token.includes("education") ||
    token.includes("educacao") ||
    token.includes("formacao") ||
    token.includes("academic")
  ) {
    return "education";
  }

  if (token.includes("skill") || token.includes("habilidade") || token.includes("competencia")) {
    return "skills";
  }

  if (token.includes("project") || token.includes("projeto")) {
    return "projects";
  }

  if (
    token.includes("certification") ||
    token.includes("certificacao") ||
    token.includes("certificate")
  ) {
    return "certifications";
  }

  if (token.includes("language") || token.includes("idioma")) {
    return "languages";
  }

  return "custom";
};

const normalizeHeader = (rawHeader: unknown, fallback: HeaderContent): HeaderContent => {
  const source = isRecord(rawHeader) ? rawHeader : {};

  return {
    fullName: toSafeText(source.fullName, 120) || fallback.fullName,
    role: toSafeText(source.role, 120) || fallback.role,
    email: toSafeText(source.email, 120) || fallback.email,
    phone: toSafeText(source.phone, 80) || fallback.phone,
    location: toSafeText(source.location, 120) || fallback.location,
    // O editor separa o texto em rua, bairro, cidade e UF (locationPartsOf).
    street: fallback.street ?? "",
    neighborhood: fallback.neighborhood ?? "",
    city: fallback.city ?? "",
    state: fallback.state ?? "",
    birthDate: toSafeText(source.birthDate, 40) || (fallback.birthDate ?? ""),
    nationality: toSafeText(source.nationality, 60) || (fallback.nationality ?? ""),
    driverLicense: toSafeText(source.driverLicense, 40) || (fallback.driverLicense ?? ""),
    maritalStatus: toSafeText(source.maritalStatus, 40) || (fallback.maritalStatus ?? ""),
    website: toSafeText(source.website, 160) || fallback.website,
    linkedIn: toSafeText(source.linkedIn ?? source.linkedin, 160) || fallback.linkedIn,
    github: toSafeText(source.github, 160) || fallback.github
  };
};

const buildFieldLookup = (rawFields: Record<string, unknown>): Map<string, string> => {
  const lookup = new Map<string, string>();

  for (const [key, value] of Object.entries(rawFields)) {
    const normalizedKey = normalizeToken(key);
    if (!normalizedKey) {
      continue;
    }

    const normalizedValue = toSafeText(value, MAX_LONG_TEXT_LENGTH, true);
    if (!normalizedValue) {
      continue;
    }

    lookup.set(normalizedKey, normalizedValue);
  }

  return lookup;
};

const readField = (
  lookup: Map<string, string>,
  primaryKey: string,
  fallbackFields: Record<string, unknown>,
  options?: {
    maxLength?: number;
    preserveLineBreaks?: boolean;
  }
): string => {
  const maxLength = options?.maxLength ?? MAX_FIELD_LENGTH;
  const preserveLineBreaks = options?.preserveLineBreaks ?? false;

  const direct = toSafeText(fallbackFields[primaryKey], maxLength, preserveLineBreaks);
  if (direct) {
    return direct;
  }

  const aliases = fieldAliasMap[primaryKey] ?? [primaryKey];

  for (const alias of aliases) {
    const hit = lookup.get(normalizeToken(alias));
    if (hit) {
      return toSafeText(hit, maxLength, preserveLineBreaks);
    }
  }

  return "";
};

const createEmptyFields = (type: SectionType): Record<string, string> => {
  if (type === "custom") {
    return { field_1: "" };
  }

  return (sectionFieldMap[type] ?? []).reduce<Record<string, string>>((acc, key) => {
    acc[key] = "";
    return acc;
  }, {});
};

const normalizeSectionItems = (type: SectionType, rawItems: unknown): NormalizedSectionItem[] => {
  const items = Array.isArray(rawItems) ? rawItems.slice(0, MAX_ITEMS_PER_SECTION) : [];

  const normalized = items
    .map<NormalizedSectionItem | null>((entry) => {
      if (!isRecord(entry)) {
        return null;
      }

      const sourceFields = isRecord(entry.fields) ? entry.fields : entry;

      if (type === "custom") {
        const fields = Object.entries(sourceFields).slice(0, 8).reduce<Record<string, string>>((acc, [key, value]) => {
          const normalizedKey = toSafeText(key, 30).replace(/\s+/g, "_");
          const normalizedValue = toSafeText(value, MAX_LONG_TEXT_LENGTH, true);

          if (!normalizedKey || !normalizedValue) {
            return acc;
          }

          acc[normalizedKey] = normalizedValue;
          return acc;
        }, {});

        if (Object.keys(fields).length === 0) {
          return null;
        }

        return {
          id: randomUUID() as string,
          fields
        };
      }

      const lookup = buildFieldLookup(sourceFields);
      const fields = createEmptyFields(type);

      for (const key of sectionFieldMap[type]) {
        const isLongText = key === "text" || key === "description";
        fields[key] = readField(
          lookup,
          key,
          sourceFields,
          isLongText ? { maxLength: MAX_LONG_TEXT_LENGTH, preserveLineBreaks: true } : undefined
        );
      }

      const hasValue = Object.values(fields).some((value) => value.length > 0);
      if (!hasValue) {
        return null;
      }

      return {
        id: randomUUID() as string,
        fields
      };
    })
    .filter((item): item is NormalizedSectionItem => item !== null);

  if (normalized.length > 0) {
    return normalized;
  }

  return [
    {
      id: randomUUID() as string,
      fields: createEmptyFields(type)
    }
  ];
};

const contactSectionTitleHints = [
  "contato",
  "contact",
  "dadospessoais",
  "informacoespessoais",
  "personal",
  "informacoes"
];

const contactFieldKeyHints = [
  "email",
  "mail",
  "phone",
  "telefone",
  "celular",
  "contato",
  "location",
  "local",
  "cidade",
  "endereco",
  "address",
  "linkedin",
  "github",
  "website",
  "site",
  "portfolio"
];

const isContactSectionTitle = (title: string): boolean => {
  const token = normalizeToken(title);
  return contactSectionTitleHints.some((hint) => token.includes(hint));
};

const isContactFieldKey = (key: string): boolean => {
  const token = normalizeToken(key);
  return contactFieldKeyHints.some((hint) => token.includes(hint));
};

const compactComparableValue = (value: string): string => normalizeToken(value);

const removeHeaderContactDuplicates = (
  sections: ResumeSection[],
  header: HeaderContent
): ResumeSection[] => {
  const headerValues = new Set(
    [header.email, header.phone, header.location, header.birthDate, header.nationality, header.driverLicense, header.maritalStatus, header.website, header.linkedIn, header.github]
      .map((value) => compactComparableValue(value ?? ""))
      .filter((value) => value.length > 0)
  );

  if (headerValues.size === 0) {
    return sections;
  }

  const normalized = sections
    .map<ResumeSection | null>((section) => {
      if (section.type !== "custom" || !isContactSectionTitle(section.title)) {
        return section;
      }

      const cleanedItems = section.items
        .map<ResumeSection["items"][number] | null>((item) => {
          const filteredFields = Object.entries(item.fields).reduce<Record<string, string>>((acc, [key, value]) => {
            const normalizedValue = compactComparableValue(value);

            if (!normalizedValue) {
              return acc;
            }

            const duplicatedHeaderValue = headerValues.has(normalizedValue);
            if (duplicatedHeaderValue && isContactFieldKey(key)) {
              return acc;
            }

            acc[key] = value;
            return acc;
          }, {});

          if (Object.keys(filteredFields).length === 0) {
            return null;
          }

          return {
            ...item,
            fields: filteredFields
          };
        })
        .filter((item): item is ResumeSection["items"][number] => item !== null);

      if (cleanedItems.length === 0) {
        return null;
      }

      return {
        ...section,
        items: cleanedItems
      };
    })
    .filter((section): section is ResumeSection => section !== null);

  return normalized.length > 0 ? normalized : sections;
};

const normalizeSections = (rawSections: unknown, fallbackSections: ResumeSection[]): ResumeSection[] => {
  if (!Array.isArray(rawSections) || rawSections.length === 0) {
    return clone(fallbackSections);
  }

  const normalized = rawSections.slice(0, MAX_SECTIONS).flatMap((entry) => {
    if (!isRecord(entry)) {
      return [];
    }

    const type = normalizeSectionType(entry.type);
    const title = toSafeText(entry.title, 60) || defaultSectionTitleMap[type] || "Secao";

    const items = normalizeSectionItems(type, entry.items);

    const section: ResumeSection = {
      id: randomUUID() as string,
      type,
      title,
      items,
      pageBreakBefore: false,
      layoutColumn: "auto"
    };

    return [section];
  });

  if (normalized.length > 0) {
    return normalized;
  }

  return clone(fallbackSections);
};

const normalizeTheme = (rawTheme: unknown, fallbackTheme: ResumeTheme): ResumeTheme => {
  const source = isRecord(rawTheme) ? rawTheme : {};

  const font: ResumeTheme["font"] =
    typeof source.font === "string" && fontOptions.includes(source.font as (typeof fontOptions)[number])
      ? (source.font as ResumeTheme["font"])
      : fallbackTheme.font;

  const spacing: ResumeTheme["spacing"] =
    typeof source.spacing === "string" &&
    spacingOptions.includes(source.spacing as (typeof spacingOptions)[number])
      ? (source.spacing as ResumeTheme["spacing"])
      : fallbackTheme.spacing;

  const fontSizeLevel = source.fontSizeLevel === "large" || source.fontSizeLevel === "normal"
    ? source.fontSizeLevel
    : fallbackTheme.fontSizeLevel;

  return {
    primaryColor: normalizeHexColor(source.primaryColor, fallbackTheme.primaryColor),
    secondaryColor: normalizeHexColor(source.secondaryColor, fallbackTheme.secondaryColor),
    textColor: normalizeHexColor(source.textColor, fallbackTheme.textColor),
    font,
    spacing,
    fontSizeLevel
  };
};

const readGeminiOutputText = (responseBody: unknown): string => {
  if (!isRecord(responseBody)) {
    throw new HttpError(502, "Resposta invalida da IA.");
  }

  if (!Array.isArray(responseBody.candidates) || responseBody.candidates.length === 0) {
    const promptFeedback = responseBody.promptFeedback;
    if (isRecord(promptFeedback) && typeof promptFeedback.blockReason === "string") {
      throw new HttpError(502, `Resposta bloqueada pela IA: ${promptFeedback.blockReason}.`);
    }

    throw new HttpError(502, "A IA nao retornou candidatos para analise.");
  }

  const texts: string[] = [];

  for (const candidate of responseBody.candidates) {
    if (!isRecord(candidate) || !isRecord(candidate.content) || !Array.isArray(candidate.content.parts)) {
      continue;
    }

    for (const part of candidate.content.parts) {
      if (!isRecord(part)) {
        continue;
      }

      const text = part.text;
      if (typeof text === "string" && text.trim()) {
        texts.push(text.trim());
      }
    }
  }

  if (texts.length > 0) {
    return texts.join("\n").trim();
  }

  throw new HttpError(502, "A IA nao retornou texto para analise.");
};

const readOpenAIOutputText = (responseBody: unknown): string => {
  if (!isRecord(responseBody)) {
    throw new HttpError(502, "Resposta invalida da IA.");
  }

  if (responseBody.status === "incomplete") {
    // O texto viria cortado no meio do JSON.
    throw new HttpError(502, "A resposta da IA veio incompleta (passou do limite de tamanho). Tente um texto menor.");
  }

  if (typeof responseBody.output_text === "string" && responseBody.output_text.trim()) {
    return responseBody.output_text.trim();
  }

  if (!Array.isArray(responseBody.output)) {
    throw new HttpError(502, "A IA nao retornou conteudo para analise.");
  }

  const texts: string[] = [];

  for (const outputItem of responseBody.output) {
    if (!isRecord(outputItem) || !Array.isArray(outputItem.content)) {
      continue;
    }

    for (const contentItem of outputItem.content) {
      if (!isRecord(contentItem)) {
        continue;
      }

      const text = contentItem.text;
      if (typeof text === "string" && text.trim()) {
        texts.push(text.trim());
      }
    }
  }

  if (texts.length > 0) {
    return texts.join("\n").trim();
  }

  throw new HttpError(502, "A IA nao retornou texto para analise.");
};

const parseJsonFromModel = (modelText: string): unknown => {
  const withoutFence = modelText
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    return JSON.parse(withoutFence);
  } catch {
    const firstBrace = withoutFence.indexOf("{");
    const lastBrace = withoutFence.lastIndexOf("}");

    if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
      throw new HttpError(502, "A IA retornou um formato invalido.");
    }

    const slice = withoutFence.slice(firstBrace, lastBrace + 1);

    try {
      return JSON.parse(slice);
    } catch {
      throw new HttpError(502, "Nao foi possivel interpretar o JSON da IA.");
    }
  }
};

const extractProviderErrorDetails = (
  rawText: string
): {
  message: string | null;
  statusCode: number | null;
} => {
  if (!rawText.trim()) {
    return { message: null, statusCode: null };
  }

  try {
    const parsed = JSON.parse(rawText) as unknown;
    if (!isRecord(parsed)) {
      return { message: null, statusCode: null };
    }

    const errorNode = parsed.error;
    if (!isRecord(errorNode)) {
      return { message: null, statusCode: null };
    }

    const message = typeof errorNode.message === "string" ? errorNode.message : null;
    const providerCode = typeof errorNode.code === "number" ? errorNode.code : null;
    const statusCode =
      providerCode !== null && providerCode >= 400 && providerCode <= 599 ? providerCode : null;

    return { message, statusCode };
  } catch {
    return { message: null, statusCode: null };
  }
};

const isTextLikeMime = (mimeType: string): boolean => {
  const token = mimeType.toLowerCase();

  if (token.startsWith("text/")) {
    return true;
  }

  return (
    token === "application/json" ||
    token === "application/xml" ||
    token === "application/x-yaml" ||
    token === "application/yaml"
  );
};

const toBase64 = (buffer: Buffer): string => {
  return buffer.toString("base64");
};

const toDataUrl = (buffer: Buffer, mimeType: string): string =>
  `data:${mimeType || "application/octet-stream"};base64,${toBase64(buffer)}`;

const resolveLlmSelection = (input: { llmProvider?: string; llmModel?: string }): ResolvedLlmSelection => {
  const provider = normalizeProvider(input.llmProvider);

  if (provider === "gemini") {
    if (!env.GEMINI_API_KEY) {
      throw new HttpError(503, "Gemini nao configurado. Defina GEMINI_API_KEY no backend/.env.");
    }

    return {
      provider,
      model: normalizeModelName(input.llmModel, env.GEMINI_MODEL),
      apiKey: env.GEMINI_API_KEY
    };
  }

  if (!env.OPENAI_API_KEY) {
    throw new HttpError(503, "ChatGPT nao configurado. Defina OPENAI_API_KEY no backend/.env.");
  }

  return {
    provider,
    model: normalizeModelName(input.llmModel, env.OPENAI_MODEL),
    apiKey: env.OPENAI_API_KEY
  };
};

const postJson = async (input: {
  url: string;
  apiKey?: string;
  body: unknown;
  signal: AbortSignal;
  extraHeaders?: Record<string, string>;
}): Promise<string> => {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...input.extraHeaders
  };

  if (input.apiKey) {
    headers.Authorization = `Bearer ${input.apiKey}`;
  }

  const response = await fetch(input.url, {
    method: "POST",
    headers,
    body: JSON.stringify(input.body),
    signal: input.signal
  });

  const responseText = await response.text();

  if (!response.ok) {
    const providerError = extractProviderErrorDetails(responseText);
    throw new HttpError(
      providerError.statusCode ?? response.status ?? 502,
      providerError.message
        ? `Falha na analise por IA: ${providerError.message}`
        : `Falha na analise por IA (status ${response.status}).`
    );
  }

  return responseText;
};

const buildUserInstructionText =
  "Copie fielmente a estrutura visual e textual do modelo de curriculo enviado para o formato JSON exigido. " +
  "O objetivo e permitir edicao completa no editor deste sistema sem perder o padrao do modelo.";

/** Pedido generico ao modelo: prompt de sistema, instrucao e (opcional) um arquivo. Resposta em JSON. */
export interface ModelRequest {
  system: string;
  instruction: string;
  file?: TemplateImportFile;
  temperature?: number;
  maxOutputTokens?: number;
}

const requestModelTextFromGemini = async (
  selection: ResolvedLlmSelection,
  request: ModelRequest,
  signal: AbortSignal
): Promise<string> => {
  const parts: Array<Record<string, unknown>> = [{ text: request.instruction }];
  const file = request.file;
  const mimeType = file?.mimeType || "application/octet-stream";

  if (!file) {
    // So texto.
  } else if (mimeType.toLowerCase().startsWith("image/")) {
    parts.push({
      inlineData: {
        mimeType,
        data: toBase64(file.buffer)
      }
    });
  } else if (isTextLikeMime(mimeType)) {
    parts.push({
      text: `Conteudo textual do arquivo:\n${file.buffer.toString("utf-8").slice(0, MAX_TEXT_FILE_CHARS)}`
    });
  } else {
    parts.push({
      inlineData: {
        mimeType,
        data: toBase64(file.buffer)
      }
    });
  }

  const payload = {
    systemInstruction: {
      role: "system",
      parts: [{ text: request.system }]
    },
    contents: [{ role: "user", parts }],
    generationConfig: {
      temperature: request.temperature ?? 0.1,
      maxOutputTokens: request.maxOutputTokens ?? 4096,
      responseMimeType: "application/json",
      thinkingConfig: {
        thinkingBudget: 0
      }
    }
  };

  const endpoint =
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(selection.model)}:generateContent?key=${encodeURIComponent(selection.apiKey)}`;

  const responseText = await postJson({
    url: endpoint,
    body: payload,
    signal
  });

  let parsedProviderResponse: unknown;

  try {
    parsedProviderResponse = JSON.parse(responseText);
  } catch {
    throw new HttpError(502, "Resposta invalida do provedor de IA.");
  }

  return readGeminiOutputText(parsedProviderResponse);
};

/**
 * Parametros opcionais que cada modelo da OpenAI ja recusou ("Unsupported parameter").
 * Ex.: modelos de raciocinio nao aceitam `temperature`; os antigos nao aceitam `reasoning`.
 * Fica em memoria: o primeiro pedido descobre, os seguintes ja vao sem.
 */
const unsupportedOpenAIParams = new Map<string, Set<string>>();

const unsupportedParamFrom = (error: unknown): string | null => {
  if (!(error instanceof HttpError) || error.statusCode !== 400) {
    return null;
  }
  // "Unsupported parameter: 'temperature' ..." ou "... 'reasoning.effort' ..."
  const match = /Unsupported parameter:\s*'([\w.]+)'/i.exec(error.message);
  return match ? match[1].split(".")[0] : null;
};

const postOpenAIWithFallback = async (
  selection: ResolvedLlmSelection,
  signal: AbortSignal,
  request: { temperature: number; maxOutputTokens: number; input: unknown }
): Promise<string> => {
  const unsupported = unsupportedOpenAIParams.get(selection.model) ?? new Set<string>();
  unsupportedOpenAIParams.set(selection.model, unsupported);

  // Um parametro recusado por vez: temperature e reasoning (no maximo 2 novas tentativas).
  for (let attempt = 0; ; attempt++) {
    const reasoning = !unsupported.has("reasoning");
    const payload: Record<string, unknown> = {
      model: selection.model,
      input: request.input,
      // Modelos de raciocinio gastam tokens de saida pensando: sem folga, o JSON vem cortado.
      max_output_tokens: reasoning ? Math.max(request.maxOutputTokens * 4, 16000) : request.maxOutputTokens
    };
    if (!unsupported.has("temperature")) {
      payload.temperature = request.temperature;
    }
    if (reasoning) {
      payload.reasoning = { effort: "low" };
    }

    try {
      return await postJson({
        url: "https://api.openai.com/v1/responses",
        apiKey: selection.apiKey,
        body: payload,
        signal
      });
    } catch (error) {
      const param = unsupportedParamFrom(error);
      if (!param || !(param in payload) || param === "model" || param === "input" || attempt >= 2) {
        throw error;
      }
      unsupported.add(param);
    }
  }
};

const requestModelTextFromOpenAI = async (
  selection: ResolvedLlmSelection,
  request: ModelRequest,
  signal: AbortSignal
): Promise<string> => {
  const content: Array<Record<string, unknown>> = [
    {
      type: "input_text",
      text: request.instruction
    }
  ];

  const file = request.file;
  const mimeType = file?.mimeType || "application/octet-stream";

  if (!file) {
    // So texto.
  } else if (mimeType.toLowerCase().startsWith("image/")) {
    content.push({
      type: "input_image",
      image_url: toDataUrl(file.buffer, mimeType),
      detail: "high"
    });
  } else if (isTextLikeMime(mimeType)) {
    content.push({
      type: "input_text",
      text: `Conteudo textual do arquivo:\n${file.buffer.toString("utf-8").slice(0, MAX_TEXT_FILE_CHARS)}`
    });
  } else {
    content.push({
      type: "input_file",
      filename: file.fileName || "modelo-curriculo",
      file_data: toDataUrl(file.buffer, mimeType)
    });
  }

  const responseText = await postOpenAIWithFallback(selection, signal, {
    temperature: request.temperature ?? 0.1,
    maxOutputTokens: request.maxOutputTokens ?? 4096,
    input: [
      {
        role: "system",
        content: [{ type: "input_text", text: request.system }]
      },
      {
        role: "user",
        content
      }
    ]
  });

  let parsedProviderResponse: unknown;

  try {
    parsedProviderResponse = JSON.parse(responseText);
  } catch {
    throw new HttpError(502, "Resposta invalida do provedor de IA.");
  }

  return readOpenAIOutputText(parsedProviderResponse);
};

/** Provedores com chave configurada no servidor (o frontend so oferece esses). */
export const getConfiguredProviders = (): Array<{ id: LlmProvider; model: string; configured: boolean }> => [
  { id: "gemini", model: env.GEMINI_MODEL, configured: Boolean(env.GEMINI_API_KEY) },
  { id: "chatgpt", model: env.OPENAI_MODEL, configured: Boolean(env.OPENAI_API_KEY) }
];

/** Chama o provedor escolhido com timeout e erros padronizados. Devolve o texto bruto do modelo. */
export const callModel = async (
  selectionInput: { llmProvider?: string; llmModel?: string },
  request: ModelRequest
): Promise<string> => {
  const selection = resolveLlmSelection(selectionInput);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    return selection.provider === "gemini"
      ? await requestModelTextFromGemini(selection, request, controller.signal)
      : await requestModelTextFromOpenAI(selection, request, controller.signal);
  } catch (error) {
    if (error instanceof HttpError) {
      throw error;
    }

    if (error instanceof Error && error.name === "AbortError") {
      throw new HttpError(504, "Tempo limite excedido ao chamar a IA.");
    }

    throw new HttpError(502, "Nao foi possivel chamar o provedor de IA.");
  } finally {
    clearTimeout(timeout);
  }
};

export { parseJsonFromModel };

export interface TemplateImportFile {
  fileName: string;
  mimeType: string;
  size: number;
  buffer: Buffer;
}

export interface AnalyzeTemplateInput {
  file: TemplateImportFile;
  llmProvider?: string;
  llmModel?: string;
  currentTitle: string;
  currentTemplateId: TemplateId;
  currentContent: ResumeContent;
  currentTheme: ResumeTheme;
}

export interface AnalyzeTemplateOutput {
  title: string;
  templateId: TemplateId;
  content: ResumeContent;
  theme: ResumeTheme;
}

export const analyzeTemplateWithAI = async (input: AnalyzeTemplateInput): Promise<AnalyzeTemplateOutput> => {
  if (!input.file.buffer.length || input.file.size <= 0) {
    throw new HttpError(400, "Arquivo vazio.");
  }

  if (input.file.size > MAX_FILE_SIZE_BYTES) {
    throw new HttpError(413, "Arquivo excede limite de 8MB.");
  }

  const modelRawText = await callModel(
    { llmProvider: input.llmProvider, llmModel: input.llmModel },
    { system: systemPrompt, instruction: buildUserInstructionText, file: input.file }
  );

  const jsonFromModel = parseJsonFromModel(modelRawText);
  let parsedDraft: z.infer<typeof aiDraftSchema>;

  try {
    parsedDraft = aiDraftSchema.parse(jsonFromModel);
  } catch {
    throw new HttpError(502, "A IA retornou estrutura fora do formato esperado.");
  }

  const contentNode = isRecord(parsedDraft.content) ? parsedDraft.content : {};
  const rawHeader = parsedDraft.header ?? (isRecord(contentNode.header) ? contentNode.header : {});
  const rawSections = parsedDraft.sections ?? contentNode.sections ?? [];
  const rawTheme = parsedDraft.theme ?? contentNode.theme ?? {};

  const fallbackContent = clone(input.currentContent);
  // Sem curriculo atual (onboarding), nada de conteudo de exemplo: so o que a IA extraiu.
  const fallbackSections = fallbackContent.sections;

  const normalizedContent: ResumeContent = {
    header: normalizeHeader(rawHeader, fallbackContent.header),
    sections: normalizeSections(rawSections, fallbackSections)
  };

  const cleanedSections = removeHeaderContactDuplicates(
    normalizedContent.sections,
    normalizedContent.header
  );

  return {
    title: toSafeText(parsedDraft.title, 120) || input.currentTitle,
    templateId: normalizeTemplateId(parsedDraft.templateId, input.currentTemplateId),
    content: {
      ...normalizedContent,
      sections: cleanedSections
    },
    theme: normalizeTheme(rawTheme, input.currentTheme ?? defaultTheme)
  };
};
