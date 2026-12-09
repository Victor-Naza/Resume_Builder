import type { AiImportResultDto, LlmProviderId } from "@curriculo/shared";
import { useMutation } from "@tanstack/react-query";
import { analyzeImportRequest } from "./ai";
import { isResumeJsonFile, parseResumeJson } from "./utils/resume-json";

export interface ImportSourceInput {
  file?: File;
  text?: string;
  provider: LlmProviderId | null;
}

/**
 * Le a origem escolhida e devolve a proposta de curriculo (nada e salvo):
 * backup .json e lido aqui mesmo, sem IA; o resto vai para a IA do servidor.
 */
export const useImportAnalysis = (resumeId?: string) =>
  useMutation({
    mutationFn: async (input: ImportSourceInput): Promise<AiImportResultDto> => {
      if (input.file && isResumeJsonFile(input.file)) {
        return parseResumeJson(await input.file.text());
      }

      if (!input.provider) {
        throw new Error("A IA não está configurada no servidor.");
      }

      return analyzeImportRequest({ file: input.file, text: input.text, resumeId, llmProvider: input.provider });
    }
  });
