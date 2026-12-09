import type { AiRewriteInput, AiRewriteResultDto } from "@curriculo/shared";
import { HttpError } from "../lib/errors.js";
import { callModel, parseJsonFromModel } from "./template-import.service.js";

const systemPrompt = `
Voce revisa trechos de curriculo. Responda somente com JSON valido no formato {"text": "..."}, sem markdown.

Regras obrigatorias:
- Mantenha o idioma do texto original.
- NUNCA invente fatos: nada de numeros, porcentagens, metricas, empresas, tecnologias, certificacoes, prazos ou resultados que nao estejam no texto original. Se o original nao tem numeros, a resposta tambem nao tem.
- Pode reorganizar, cortar repeticoes, corrigir gramatica e trocar por verbos de acao.
- Nao use emojis nem negrito.
`.trim();

const kindRules: Record<AiRewriteInput["kind"], string> = {
  summary: "E um resumo profissional: 2 a 4 frases corridas, sem topicos, em primeira pessoa implicita (sem 'eu').",
  experience: "E a descricao de uma experiencia: topicos curtos, um por linha, cada um comecando com '- ' e um verbo de acao no passado.",
  project: "E a descricao de um projeto: topicos curtos, um por linha, cada um comecando com '- '.",
  generic: "Mantenha o formato do original (frases ou topicos)."
};

const goalRules: Record<AiRewriteInput["goal"], string> = {
  improve: "Objetivo: deixar mais claro, direto e com foco em impacto, usando so o que o texto ja diz.",
  shorten: "Objetivo: reduzir cerca de 40% mantendo o essencial.",
  tailor:
    "Objetivo: destacar o que do texto original e relevante para a vaga abaixo. Use a terminologia da vaga apenas quando o texto original ja comprova aquele ponto; nunca acrescente requisitos da vaga que o texto nao menciona."
};

/** Numeros (com %/x) presentes no texto, normalizados: "30 %" -> "30%". */
const numbersIn = (text: string): Set<string> =>
  new Set(Array.from(text.matchAll(/\d+(?:[.,]\d+)?\s*(?:%|x\b)?/gi), (match) => match[0].replace(/\s+/g, "").toLowerCase()));

export const rewriteWithAI = async (input: AiRewriteInput): Promise<AiRewriteResultDto> => {
  const instruction = [
    kindRules[input.kind],
    goalRules[input.goal],
    input.context ? `Contexto do item: ${input.context}` : "",
    input.goal === "tailor" && input.jobDescription ? `Descricao da vaga:\n${input.jobDescription}` : "",
    `Texto original:\n${input.text}`
  ]
    .filter(Boolean)
    .join("\n\n");

  const raw = await callModel(
    { llmProvider: input.llmProvider, llmModel: input.llmModel },
    { system: systemPrompt, instruction, temperature: 0.3, maxOutputTokens: 1500 }
  );

  const parsed = parseJsonFromModel(raw) as { text?: unknown } | null;
  const text = typeof parsed?.text === "string" ? parsed.text.trim() : "";
  if (!text) {
    throw new HttpError(502, "A IA nao retornou uma sugestao.");
  }

  const original = numbersIn(input.text);
  const invented = Array.from(numbersIn(text)).filter((value) => !original.has(value));
  const warnings = invented.length
    ? [`A sugestão tem números que não estão no seu texto (${invented.join(", ")}). Confira antes de aceitar.`]
    : [];

  return { text, warnings };
};
