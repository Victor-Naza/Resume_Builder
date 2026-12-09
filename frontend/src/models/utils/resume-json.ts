import {
  defaultTheme,
  resumeContentSchema,
  resumeThemeSchema,
  templateIds,
  type ResumeContent,
  type ResumeDto,
  type ResumeTheme,
  type TemplateId
} from "@curriculo/shared";
import { z } from "zod";

/**
 * Formato de backup/portabilidade: o curriculo inteiro (conteudo, tema e template) em JSON.
 * Importar esse arquivo nao usa IA: os dados entram exatamente como foram exportados.
 */
export const RESUME_JSON_FORMAT = "curriculo-json";

export interface ResumeJsonData {
  title: string;
  templateId: TemplateId;
  content: ResumeContent;
  theme: ResumeTheme;
}

const fileSchema = z.object({
  format: z.literal(RESUME_JSON_FORMAT),
  version: z.literal(1),
  title: z.string().trim().min(1).max(120),
  templateId: z.enum(templateIds),
  content: resumeContentSchema,
  theme: resumeThemeSchema.optional()
});

export const toResumeJson = (resume: ResumeDto): string =>
  JSON.stringify(
    {
      format: RESUME_JSON_FORMAT,
      version: 1,
      exportedAt: new Date().toISOString(),
      title: resume.title,
      templateId: resume.templateId,
      content: resume.content,
      theme: resume.theme
    },
    null,
    2
  );

export const resumeJsonFileName = (resume: ResumeDto): string => {
  const base = (resume.content.header.fullName || resume.title || "curriculo")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
  return `Curriculo_${base || "backup"}.json`;
};

export const isResumeJsonFile = (file: File): boolean =>
  file.type === "application/json" || file.name.toLowerCase().endsWith(".json");

/** Valida um arquivo exportado por este app. Lanca Error com mensagem para o usuario. */
export const parseResumeJson = (text: string): ResumeJsonData => {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error("O arquivo não é um JSON válido.");
  }

  const parsed = fileSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error("Este JSON não é um backup de currículo exportado por este app.");
  }

  // Ids novos evitam colisao com um curriculo de onde o backup foi tirado.
  const content: ResumeContent = {
    header: parsed.data.content.header,
    sections: parsed.data.content.sections.map((section) => ({
      ...section,
      id: crypto.randomUUID(),
      items: section.items.map((item) => ({ ...item, id: crypto.randomUUID() }))
    }))
  };

  return {
    title: parsed.data.title,
    templateId: parsed.data.templateId,
    content,
    theme: { ...defaultTheme, ...parsed.data.theme }
  };
};
