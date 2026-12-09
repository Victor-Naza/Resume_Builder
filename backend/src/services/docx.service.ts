import { headerContactLine, resumeToSections, type FontOption, type PageMargin, type ResumeDto } from "@curriculo/shared";
import { createZip } from "../lib/zip.js";

/**
 * DOCX de uma coluna, com estilos reais (Titulo, Titulo 1): o formato que ATS e recrutadores
 * editam com mais facilidade. Cores e fonte seguem o tema; fontes web viram equivalentes do Office.
 */

const officeFont: Record<FontOption, string> = {
  sourceSans: "Calibri",
  merriweather: "Georgia",
  montserrat: "Arial"
};

/** Margens da pagina em twips (1 cm = 567). */
const marginTwips: Record<PageMargin, number> = { narrow: 567, normal: 850, wide: 1134 };

const pageTwips = {
  a4: { width: 11906, height: 16838 },
  letter: { width: 12240, height: 15840 }
};

const escapeXml = (value: string): string =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    // Caracteres de controle sao invalidos em XML 1.0.
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "");

interface RunOptions {
  bold?: boolean;
  italic?: boolean;
  color?: string;
}

const run = (text: string, options: RunOptions = {}): string => {
  const props = [
    options.bold ? "<w:b/>" : "",
    options.italic ? "<w:i/>" : "",
    options.color ? `<w:color w:val="${options.color}"/>` : ""
  ].join("");
  return `<w:r>${props ? `<w:rPr>${props}</w:rPr>` : ""}<w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r>`;
};

interface ParagraphOptions {
  style?: string;
  keepNext?: boolean;
  bullet?: boolean;
  after?: number;
}

const paragraph = (runs: string, options: ParagraphOptions = {}): string => {
  const props = [
    options.style ? `<w:pStyle w:val="${options.style}"/>` : "",
    options.keepNext ? "<w:keepNext/>" : "",
    options.after !== undefined ? `<w:spacing w:after="${options.after}"/>` : "",
    options.bullet ? '<w:ind w:left="360" w:hanging="220"/>' : ""
  ].join("");
  return `<w:p>${props ? `<w:pPr>${props}</w:pPr>` : ""}${runs}</w:p>`;
};

/** Texto livre: cada linha vira um paragrafo; linhas com "-", "*" ou "•" viram topicos. */
const bodyParagraphs = (text: string): string[] =>
  text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const bullet = /^[-*•]\s+/.exec(line);
      return bullet ? paragraph(run(`• ${line.slice(bullet[0].length)}`), { bullet: true, after: 40 }) : paragraph(run(line));
    });

const hex = (color: string, fallback: string): string => (/^#[0-9a-f]{6}$/i.test(color) ? color.slice(1).toUpperCase() : fallback);

const buildDocument = (resume: ResumeDto): string => {
  const { header } = resume.content;
  const accent = hex(resume.theme.secondaryColor, "1A3A5F");
  const body: string[] = [];

  if (header.fullName.trim()) {
    body.push(paragraph(run(header.fullName.trim()), { style: "Title" }));
  }
  if (header.role.trim()) {
    body.push(paragraph(run(header.role.trim(), { color: accent }), { style: "Subtitle" }));
  }
  const contacts = headerContactLine(header);
  if (contacts) {
    body.push(paragraph(run(contacts), { after: 120 }));
  }

  for (const section of resumeToSections(resume.content)) {
    if (!section.items.length) {
      continue;
    }

    body.push(paragraph(run(section.title || "Seção"), { style: "Heading1" }));
    for (const item of section.items) {
      if (item.heading) {
        body.push(paragraph(run(item.heading, { bold: true }), { keepNext: Boolean(item.meta || item.body), after: 0 }));
      }
      if (item.meta) {
        body.push(paragraph(run(item.meta, { italic: true, color: "555555" }), { keepNext: Boolean(item.body), after: 40 }));
      }
      body.push(...bodyParagraphs(item.body));
    }
  }

  const format = resume.theme.pageFormat ?? "a4";
  const margin = marginTwips[resume.theme.pageMargin ?? "normal"];
  const page = pageTwips[format];

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<w:body>
${body.join("\n")}
<w:sectPr><w:pgSz w:w="${page.width}" w:h="${page.height}"/><w:pgMar w:top="${margin}" w:right="${margin}" w:bottom="${margin}" w:left="${margin}" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr>
</w:body>
</w:document>`;
};

const buildStyles = (resume: ResumeDto): string => {
  const font = officeFont[resume.theme.font] ?? "Calibri";
  // Tamanhos em meios-pontos: corpo 10,5 pt (normal) ou 12 pt (grande).
  const bodySize = resume.theme.fontSizeLevel === "large" ? 24 : 21;
  const primary = hex(resume.theme.primaryColor, "0A66C2");
  const text = hex(resume.theme.textColor, "1C1E21");

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
<w:docDefaults>
  <w:rPrDefault><w:rPr><w:rFonts w:ascii="${font}" w:hAnsi="${font}" w:cs="${font}" w:eastAsia="${font}"/><w:color w:val="${text}"/><w:sz w:val="${bodySize}"/><w:szCs w:val="${bodySize}"/><w:lang w:val="pt-BR"/></w:rPr></w:rPrDefault>
  <w:pPrDefault><w:pPr><w:spacing w:after="80" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault>
</w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>
<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:spacing w:after="40"/></w:pPr><w:rPr><w:b/><w:sz w:val="44"/><w:szCs w:val="44"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Subtitle"><w:name w:val="Subtitle"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:spacing w:after="60"/></w:pPr><w:rPr><w:sz w:val="28"/><w:szCs w:val="28"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="240" w:after="100"/><w:pBdr><w:bottom w:val="single" w:sz="6" w:space="2" w:color="${primary}"/></w:pBdr><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:caps/><w:color w:val="${primary}"/><w:spacing w:val="10"/><w:sz w:val="24"/><w:szCs w:val="24"/></w:rPr></w:style>
</w:styles>`;
};

const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>
</Types>`;

const rootRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
</Relationships>`;

const documentRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

const coreProps = (resume: ResumeDto): string => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
<dc:title>${escapeXml(resume.content.header.fullName || resume.title)}</dc:title>
<dc:creator>${escapeXml(resume.content.header.fullName)}</dc:creator>
<dc:language>pt-BR</dc:language>
</cp:coreProperties>`;

export const exportDocx = (resume: ResumeDto): Buffer =>
  createZip([
    { name: "[Content_Types].xml", data: contentTypes },
    { name: "_rels/.rels", data: rootRels },
    { name: "docProps/core.xml", data: coreProps(resume) },
    { name: "word/document.xml", data: buildDocument(resume) },
    { name: "word/_rels/document.xml.rels", data: documentRels },
    { name: "word/styles.xml", data: buildStyles(resume) }
  ]);
