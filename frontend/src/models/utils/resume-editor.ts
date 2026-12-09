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
    id: "sidebar",
    label: "Lateral",
    description: "Contato e resumo numa coluna colorida; seções com ícones ao longo de uma linha.",
    ats: false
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
  /** Exemplo de preenchimento, mostrado com o campo vazio. */
  placeholder?: string;
  /** Dica curta abaixo do campo. */
  hint?: string;
}

const BULLET_HINT = "Um tópico por linha, começando com • ou -. Comece com um verbo: atendi, organizei, criei.";

const defaultFieldConfigMap: Record<SectionType, FieldConfig[]> = {
  summary: [
    {
      key: "text",
      label: "Texto",
      multiline: true,
      placeholder: "Ex.: Em busca da primeira oportunidade na área administrativa.\nFacilidade para aprender e trabalhar em equipe.",
      hint: "2 a 4 frases sobre você e o que procura. Uma por linha vira tópico em alguns modelos."
    }
  ],
  experience: [
    { key: "role", label: "Cargo", placeholder: "Ex.: Auxiliar administrativo" },
    { key: "company", label: "Empresa", placeholder: "Ex.: Mercado Bom Preço" },
    { key: "startDate", label: "Início", placeholder: "Ex.: 03/2022" },
    { key: "endDate", label: "Fim", placeholder: "Ex.: 12/2023 ou Atual" },
    { key: "location", label: "Local", placeholder: "Ex.: Fortaleza - CE" },
    {
      key: "description",
      label: "Descrição",
      multiline: true,
      placeholder: "• Atendi clientes no balcão e por telefone\n• Organizei o estoque e os pedidos da semana",
      hint: BULLET_HINT
    }
  ],
  education: [
    { key: "degree", label: "Curso/Título", placeholder: "Ex.: Técnico em Administração" },
    { key: "institution", label: "Instituição", placeholder: "Ex.: Escola Técnica Estadual" },
    { key: "startDate", label: "Início", placeholder: "Ex.: 2021" },
    { key: "endDate", label: "Fim", placeholder: "Ex.: 2023 ou Cursando" },
    { key: "description", label: "Descrição", multiline: true, placeholder: "Ex.: Trabalho de conclusão sobre controle de estoque" }
  ],
  skills: [
    {
      key: "name",
      label: "Habilidades (separadas por vírgula)",
      multiline: true,
      placeholder: "Ex.: Excel - Intermediário, Atendimento ao cliente, Inglês básico",
      hint: "Separe por vírgula. Se quiser, indique o nível: Excel - Intermediário."
    }
  ],
  projects: [
    { key: "name", label: "Projeto", placeholder: "Ex.: Site para uma ONG de adoção de animais" },
    { key: "link", label: "Link", placeholder: "Ex.: github.com/seuusuario/projeto" },
    {
      key: "description",
      label: "Descrição",
      multiline: true,
      placeholder: "• Objetivo: facilitar a adoção de animais pela internet\n• Tecnologias: HTML, CSS e JavaScript",
      hint: "Conte o objetivo, o que você fez e as ferramentas usadas. Um tópico por linha."
    }
  ],
  certifications: [
    { key: "name", label: "Certificação", placeholder: "Ex.: Excel Básico" },
    { key: "issuer", label: "Emissor", placeholder: "Ex.: Senac" },
    { key: "year", label: "Ano", placeholder: "Ex.: 2024" }
  ],
  languages: [
    { key: "language", label: "Idioma", placeholder: "Ex.: Inglês" },
    { key: "level", label: "Nível", placeholder: "Ex.: Básico, Intermediário ou Fluente" }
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
