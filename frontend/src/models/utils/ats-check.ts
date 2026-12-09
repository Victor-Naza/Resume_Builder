import { normalizeSectionTitle, type ResumeDto, type SectionType, type TemplateId } from "@curriculo/shared";
import { PLACEHOLDER_PATTERN } from "../suggestions";
import type { EditorTarget } from "./editor-target";
import { templateOptions } from "./resume-editor";

/** O que um alerta propoe fazer. Toda verificacao vem com uma acao (abrir, corrigir ou adicionar). */
export type CheckAction =
  | { kind: "open"; target: EditorTarget; label: string }
  | { kind: "template"; templateId: TemplateId; label: string }
  | { kind: "renameSection"; sectionId: string; title: string; label: string }
  | { kind: "scale"; value: number; label: string }
  | { kind: "addSection"; type: SectionType; label: string };

export type CheckSeverity = "error" | "warning" | "info";

export interface CheckIssue {
  id: string;
  severity: CheckSeverity;
  message: string;
  action: CheckAction;
}

export interface CheckReport {
  score: number;
  issues: CheckIssue[];
}

/** Templates de uma coluna (leitura linear), segundo o catalogo da galeria. */
const SINGLE_COLUMN: TemplateId[] = templateOptions.filter((option) => option.ats).map((option) => option.id);
/** Abaixo disto o corpo do texto fica menor que ~9,5 pt no PDF. */
const MIN_BODY_PT = 9.5;
const LONG_PARAGRAPH = 600;

const normalize = (value: string): string =>
  value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/** Titulos que os ATS reconhecem para cada tipo de secao (ja normalizados). */
const conventionalTitles: Partial<Record<SectionType, string[]>> = {
  summary: ["resumo", "resumo profissional", "perfil", "perfil profissional", "objetivo", "sobre mim", "summary", "profile", "about"],
  experience: ["experiencia", "experiencias", "experiencia profissional", "historico profissional", "experience", "work experience", "professional experience"],
  education: ["educacao", "formacao", "formacao academica", "escolaridade", "education"],
  skills: ["habilidades", "competencias", "competencias tecnicas", "habilidades tecnicas", "conhecimentos", "skills", "technical skills"],
  projects: ["projetos", "projetos pessoais", "portfolio", "projects"],
  certifications: ["certificacoes", "certificados", "cursos", "cursos e certificacoes", "certifications", "licenses"],
  languages: ["idiomas", "linguas", "languages"]
};

/** Trechos do conteudo de exemplo que o usuario provavelmente esqueceu de trocar. */
const placeholderHints = ["nome completo", "cargo desejado", "email@exemplo.com", "empresa exemplo", "universidade exemplo", "github.com/exemplo", "seuperfil", "seuusuario"];

const severityPenalty: Record<CheckSeverity, number> = { error: 15, warning: 7, info: 2 };

export const checkResume = (resume: ResumeDto): CheckReport => {
  const issues: CheckIssue[] = [];
  const { header, sections } = resume.content;
  const headerTarget: EditorTarget = { kind: "header" };
  const add = (issue: CheckIssue) => issues.push(issue);

  if (!header.fullName.trim()) {
    add({ id: "name", severity: "error", message: "O currículo está sem nome.", action: { kind: "open", target: headerTarget, label: "Preencher" } });
  }
  if (!header.email.trim()) {
    add({ id: "email", severity: "error", message: "Falta um e-mail de contato.", action: { kind: "open", target: headerTarget, label: "Adicionar" } });
  }
  if (!header.phone.trim()) {
    add({ id: "phone", severity: "warning", message: "Falta um telefone de contato.", action: { kind: "open", target: headerTarget, label: "Adicionar" } });
  }
  if (!header.linkedIn.trim()) {
    add({ id: "linkedin", severity: "info", message: "Recrutadores costumam procurar o LinkedIn no cabeçalho.", action: { kind: "open", target: headerTarget, label: "Adicionar" } });
  }

  const headerText = normalize(Object.values(header).join(" "));
  if (placeholderHints.some((hint) => headerText.includes(normalize(hint)))) {
    add({ id: "placeholder-header", severity: "error", message: "O cabeçalho ainda tem texto de exemplo.", action: { kind: "open", target: headerTarget, label: "Revisar" } });
  }

  if (!sections.some((section) => section.type === "summary")) {
    add({ id: "summary", severity: "info", message: "Um resumo de 2 a 3 linhas ajuda o recrutador e o ATS a entender seu perfil.", action: { kind: "addSection", type: "summary", label: "Adicionar resumo" } });
  }
  if (!sections.some((section) => section.type === "experience")) {
    add({ id: "experience", severity: "warning", message: "Não há seção de experiência.", action: { kind: "addSection", type: "experience", label: "Adicionar" } });
  }

  for (const section of sections) {
    const target: EditorTarget = { kind: "section", id: section.id };
    const filledItems = section.items.filter((item) => Object.values(item.fields).some((value) => value.trim()));
    const name = section.title.trim() || "Sem título";

    if (!filledItems.length) {
      add({ id: `empty-${section.id}`, severity: "warning", message: `A seção “${name}” está vazia e aparece em branco no PDF.`, action: { kind: "open", target, label: "Preencher" } });
      continue;
    }

    const known = conventionalTitles[section.type];
    if (known && !known.includes(normalize(section.title))) {
      const title = normalizeSectionTitle(section.type);
      add({ id: `title-${section.id}`, severity: "warning", message: `“${name}” não é um título que os ATS reconhecem com segurança.`, action: { kind: "renameSection", sectionId: section.id, title, label: `Renomear para “${title}”` } });
    }

    const sectionText = normalize(filledItems.flatMap((item) => Object.values(item.fields)).join(" "));
    if (placeholderHints.some((hint) => sectionText.includes(normalize(hint)))) {
      add({ id: `placeholder-${section.id}`, severity: "error", message: `“${name}” ainda tem texto de exemplo.`, action: { kind: "open", target, label: "Revisar" } });
    }

    // Frases prontas trazem trechos como [curso] ou [número] para completar.
    const blank = filledItems.flatMap((item) => Object.values(item.fields)).join("\n").match(PLACEHOLDER_PATTERN)?.[0];
    if (blank) {
      add({ id: `blank-${section.id}`, severity: "error", message: `“${name}” tem um trecho para completar: ${blank}.`, action: { kind: "open", target, label: "Completar" } });
    }

    if (section.type === "experience" || section.type === "education") {
      const undated = filledItems.filter((item) => !item.fields.startDate?.trim() && !item.fields.endDate?.trim()).length;
      if (undated) {
        add({ id: `dates-${section.id}`, severity: "warning", message: `${undated} ${undated === 1 ? "item" : "itens"} de “${name}” sem datas. ATS usam as datas para calcular tempo de experiência.`, action: { kind: "open", target, label: "Adicionar datas" } });
      }
    }

    const longText = filledItems.some((item) =>
      Object.values(item.fields).some((value) => value.length > LONG_PARAGRAPH && !value.includes("\n"))
    );
    if (longText) {
      add({ id: `long-${section.id}`, severity: "info", message: `“${name}” tem parágrafos longos. Tópicos curtos (um por linha) são lidos mais rápido.`, action: { kind: "open", target, label: "Editar" } });
    }
  }

  if (!SINGLE_COLUMN.includes(resume.templateId)) {
    add({ id: "columns", severity: "warning", message: "Templates de duas colunas podem ter a ordem do texto embaralhada por alguns ATS.", action: { kind: "template", templateId: "minimal", label: "Usar Minimalista" } });
  }

  const basePx = resume.theme.fontSizeLevel === "large" ? 16 : 14;
  const bodyPt = basePx * (resume.theme.contentScale ?? 1) * 0.75;
  if (bodyPt < MIN_BODY_PT) {
    const value = Math.ceil((MIN_BODY_PT / (basePx * 0.75)) * 100) / 100;
    add({ id: "font-size", severity: "warning", message: `O texto está com cerca de ${bodyPt.toFixed(1)} pt. O recomendado é de 10 a 12 pt.`, action: { kind: "scale", value, label: `Aumentar para ${Math.round(value * 100)}%` } });
  }

  const order: Record<CheckSeverity, number> = { error: 0, warning: 1, info: 2 };
  issues.sort((a, b) => order[a.severity] - order[b.severity]);
  const score = Math.max(0, 100 - issues.reduce((sum, issue) => sum + severityPenalty[issue.severity], 0));

  return { score, issues };
};
