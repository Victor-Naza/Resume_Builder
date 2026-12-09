import type { ResumeSection, SectionType, TemplateId, SectionItem } from "@curriculo/shared";
import { normalizeSectionTitle } from "@curriculo/shared";

/**
 * `ats`: uma coluna e leitura linear, o formato que os sistemas de triagem (ATS) extraem com menos erros.
 */
/** Ordem da galeria: os mais procurados (e seguros para ATS) primeiro. */
export const templateOptions: Array<{ id: TemplateId; label: string; description: string; ats: boolean }> = [
  {
    id: "minimal",
    label: "Minimalista",
    description: "Uma coluna limpa e foco em conteúdo.",
    ats: true
  },
  {
    id: "classic",
    label: "Clássico",
    description: "Nome centralizado em serifa e títulos sublinhados. Seguro para áreas tradicionais.",
    ats: true
  },
  {
    id: "modern",
    label: "Moderno",
    description: "Cabeçalho forte e blocos destacados.",
    ats: true
  },
  {
    id: "elegant",
    label: "Elegante",
    description: "Serifa fina, cargo espaçado e bastante respiro. Bom para liderança.",
    ats: true
  },
  {
    id: "compact",
    label: "Compacto",
    description: "Títulos na lateral e pouco espaço: cabe mais em uma página.",
    ats: true
  },
  {
    id: "timeline",
    label: "Linha do tempo",
    description: "Experiência e formação em uma linha vertical com marcadores.",
    ats: true
  },
  {
    id: "contemporary",
    label: "Contemporâneo",
    description: "Faixa clara com monograma das iniciais, no lugar da foto.",
    ats: true
  },
  {
    id: "professional",
    label: "Profissional",
    description: "Duas colunas com informações laterais.",
    ats: false
  },
  {
    id: "executive",
    label: "Executivo",
    description: "Visual corporativo com leitura objetiva.",
    ats: false
  },
  {
    id: "creative",
    label: "Criativo",
    description: "Layout com destaque visual e blocos em estilo portfolio.",
    ats: false
  }
];

export const sectionTypeOptions: Array<{ type: SectionType; label: string }> = [
  { type: "summary", label: "Resumo" },
  { type: "experience", label: "Experiência" },
  { type: "education", label: "Educação" },
  { type: "skills", label: "Habilidades" },
  { type: "projects", label: "Projetos" },
  { type: "certifications", label: "Certificações" },
  { type: "languages", label: "Idiomas" },
  { type: "custom", label: "Personalizada" }
];

export interface FieldConfig {
  key: string;
  label: string;
  multiline?: boolean;
}

const defaultFieldConfigMap: Record<SectionType, FieldConfig[]> = {
  summary: [{ key: "text", label: "Texto", multiline: true }],
  experience: [
    { key: "role", label: "Cargo" },
    { key: "company", label: "Empresa" },
    { key: "startDate", label: "Início" },
    { key: "endDate", label: "Fim" },
    { key: "location", label: "Local" },
    { key: "description", label: "Descrição", multiline: true }
  ],
  education: [
    { key: "degree", label: "Curso/Título" },
    { key: "institution", label: "Instituição" },
    { key: "startDate", label: "Início" },
    { key: "endDate", label: "Fim" },
    { key: "description", label: "Descrição", multiline: true }
  ],
  skills: [{ key: "name", label: "Habilidades (separadas por vírgula)", multiline: true }],
  projects: [
    { key: "name", label: "Projeto" },
    { key: "link", label: "Link" },
    { key: "description", label: "Descrição", multiline: true }
  ],
  certifications: [
    { key: "name", label: "Certificação" },
    { key: "issuer", label: "Emissor" },
    { key: "year", label: "Ano" }
  ],
  languages: [
    { key: "language", label: "Idioma" },
    { key: "level", label: "Nível" }
  ],
  custom: [{ key: "titulo", label: "Campo", multiline: false }]
};

export const getSectionFieldConfigs = (type: SectionType): FieldConfig[] => defaultFieldConfigMap[type];

const createItem = (fields: Record<string, string>): SectionItem => ({
  id: crypto.randomUUID(),
  fields
});

export const createEmptyItem = (type: SectionType): SectionItem => {
  const fields = getSectionFieldConfigs(type).reduce<Record<string, string>>((acc, field) => {
    acc[field.key] = "";
    return acc;
  }, {});

  return createItem(fields);
};

export const createSection = (type: SectionType): ResumeSection => ({
  id: crypto.randomUUID(),
  type,
  title: normalizeSectionTitle(type),
  items: [createEmptyItem(type)],
  pageBreakBefore: false,
  layoutColumn: "auto"
});

export const reorderSections = (
  sections: ResumeSection[],
  sourceId: string,
  targetId: string
): ResumeSection[] => {
  const sourceIndex = sections.findIndex((section) => section.id === sourceId);
  const targetIndex = sections.findIndex((section) => section.id === targetId);

  if (sourceIndex === -1 || targetIndex === -1 || sourceIndex === targetIndex) {
    return sections;
  }

  const next = [...sections];
  const [moved] = next.splice(sourceIndex, 1);
  next.splice(targetIndex, 0, moved);

  return next;
};
