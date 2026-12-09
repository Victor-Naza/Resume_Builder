import type { AiImportResultDto, AiProviderDto, AiRewriteInput, AiRewriteResultDto, LlmProviderId } from "@curriculo/shared";
import { useQuery } from "@tanstack/react-query";
import { api } from "./client";
import { USE_API } from "./config";

export const providerLabels: Record<LlmProviderId, string> = {
  gemini: "Gemini",
  chatgpt: "ChatGPT"
};

export const getAiProvidersRequest = async (): Promise<AiProviderDto[]> => {
  if (!USE_API) {
    return [];
  }
  const response = await api.get<{ providers: AiProviderDto[] }>("/ai/providers");
  return response.data.providers;
};

/** Provedores com chave no servidor. Lista vazia = IA indisponivel. */
export const useAiProviders = () => {
  const query = useQuery({ queryKey: ["ai-providers"], queryFn: getAiProvidersRequest, staleTime: 5 * 60_000, retry: false });
  return { ...query, configured: (query.data ?? []).filter((provider) => provider.configured) };
};

export interface AnalyzeImportInput {
  file?: File;
  text?: string;
  /** Curriculo atual: campos que a IA nao achar continuam como estao. */
  resumeId?: string;
  llmProvider: LlmProviderId;
}

/** Analisa arquivo ou texto e devolve a proposta. Nada e salvo. */
export const analyzeImportRequest = async (input: AnalyzeImportInput): Promise<AiImportResultDto> => {
  if (!USE_API) {
    throw new Error("Importar com IA requer API ativa. Defina VITE_USE_API=true.");
  }

  const form = new FormData();
  if (input.file) {
    form.append("file", input.file);
  }
  if (input.text) {
    form.append("text", input.text);
  }
  if (input.resumeId) {
    form.append("resumeId", input.resumeId);
  }
  form.append("llmProvider", input.llmProvider);

  const response = await api.post<AiImportResultDto>("/ai/import", form, { timeout: 120_000 });
  return response.data;
};

export const rewriteRequest = async (input: AiRewriteInput): Promise<AiRewriteResultDto> => {
  const response = await api.post<AiRewriteResultDto>("/ai/rewrite", input, { timeout: 120_000 });
  return response.data;
};
