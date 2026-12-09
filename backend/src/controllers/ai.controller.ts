import type { RequestHandler } from "express";
import type { AiRewriteInput, ResumeContent, ResumeTheme } from "@curriculo/shared";
import { defaultTheme } from "@curriculo/shared";
import { HttpError } from "../lib/errors.js";
import { rewriteWithAI } from "../services/ai-rewrite.service.js";
import { getResume } from "../services/resume.service.js";
import { analyzeTemplateWithAI, getConfiguredProviders, type TemplateImportFile } from "../services/template-import.service.js";

const MAX_PASTED_TEXT = 18_000;

const emptyContent = (): ResumeContent => ({
  header: { fullName: "", role: "", email: "", phone: "", location: "", street: "", neighborhood: "", city: "", state: "", birthDate: "", nationality: "", driverLicense: "", maritalStatus: "", website: "", linkedIn: "", github: "" },
  sections: []
});

export const listProvidersController: RequestHandler = (_req, res) => {
  res.json({ providers: getConfiguredProviders() });
};

/**
 * Analisa um arquivo ou texto colado e devolve a proposta de curriculo, SEM salvar.
 * Com `resumeId`, campos que a IA nao achar ficam como estao no curriculo atual.
 */
export const analyzeImportController: RequestHandler = async (req, res, next) => {
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const text = typeof body.text === "string" ? body.text.trim() : "";

    let file: TemplateImportFile;
    if (req.file) {
      file = { fileName: req.file.originalname, mimeType: req.file.mimetype, size: req.file.size, buffer: req.file.buffer };
    } else if (text) {
      if (text.length > MAX_PASTED_TEXT) {
        throw new HttpError(413, `Texto muito longo (máximo de ${MAX_PASTED_TEXT.toLocaleString("pt-BR")} caracteres).`);
      }
      const buffer = Buffer.from(text, "utf8");
      file = { fileName: "texto-colado.txt", mimeType: "text/plain", size: buffer.length, buffer };
    } else {
      throw new HttpError(400, "Envie um arquivo ou cole o texto do currículo.");
    }

    const resumeId = typeof body.resumeId === "string" && body.resumeId ? body.resumeId : null;
    const current = resumeId ? await getResume(req.auth!.userId, resumeId) : null;

    const result = await analyzeTemplateWithAI({
      file,
      llmProvider: typeof body.llmProvider === "string" ? body.llmProvider : undefined,
      llmModel: typeof body.llmModel === "string" ? body.llmModel : undefined,
      currentTitle: current?.title ?? "Currículo importado",
      currentTemplateId: current?.templateId ?? "minimal",
      currentContent: current?.content ?? emptyContent(),
      currentTheme: (current?.theme ?? defaultTheme) as ResumeTheme
    });

    res.json(result);
  } catch (error) {
    next(error);
  }
};

export const rewriteController: RequestHandler = async (req, res, next) => {
  try {
    res.json(await rewriteWithAI(req.body as AiRewriteInput));
  } catch (error) {
    next(error);
  }
};
