import { Listbox, ListboxButton, ListboxOption, ListboxOptions, Transition } from "@headlessui/react";
import { CheckIcon, ChevronDownIcon, DocumentArrowUpIcon } from "@heroicons/react/20/solid";
import { Fragment, useRef, useState } from "react";
import { fieldLabelClass, PanelShell } from "./PanelShell";

const llmOptions = [
  {
    id: "gemini",
    label: "Gemini 2.5 Flash",
    provider: "gemini" as const,
    model: "gemini-2.5-flash",
    envHint: "GEMINI_API_KEY"
  },
  {
    id: "chatgpt",
    label: "ChatGPT 4.1 mini",
    provider: "chatgpt" as const,
    model: "gpt-4.1-mini",
    envHint: "OPENAI_API_KEY"
  }
] as const;

type LlmOptionId = (typeof llmOptions)[number]["id"];

export interface ImportRequest {
  file: File;
  llmProvider: "gemini" | "chatgpt";
  llmModel: string;
}

interface ImportPanelProps {
  pending: boolean;
  onImport: (request: ImportRequest) => void;
}

export const ImportPanel = ({ pending, onImport }: ImportPanelProps) => {
  const [selectedLlmId, setSelectedLlmId] = useState<LlmOptionId>("gemini");
  const [file, setFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const selectedLlm = llmOptions.find((option) => option.id === selectedLlmId) ?? llmOptions[0];

  return (
    <PanelShell
      title="Importar com IA"
      description="Envie um print ou arquivo de currículo (.png, .jpg, .pdf, .docx, .txt). A IA transforma no formato editável. Você pode desfazer depois."
    >
      <div className="flex flex-col gap-1">
        <span className={fieldLabelClass}>Modelo</span>
        <Listbox value={selectedLlmId} onChange={setSelectedLlmId}>
          <div className="relative">
            {/* Botão Arredondado (Pílula) */}
            <ListboxButton className="relative w-full cursor-default rounded-full border border-black/15 bg-white py-2 pl-4 pr-10 text-left text-sm transition-all focus:outline-none focus:ring-2 focus:ring-teal/50">
              <span className="block truncate">{selectedLlm.label}</span>
              <span className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-2">
                <ChevronDownIcon className="h-5 w-5 text-gray-400" aria-hidden="true" />
              </span>
            </ListboxButton>

            <Transition as={Fragment} leave="transition ease-in duration-100" leaveFrom="opacity-100" leaveTo="opacity-0">
              {/* Caixa de Opções Arredondada */}
              <ListboxOptions className="absolute z-50 mt-1 max-h-60 w-full overflow-auto rounded-2xl bg-white py-1 text-sm shadow-xl ring-1 ring-black/5 focus:outline-none">
                {llmOptions.map((option) => (
                  <ListboxOption
                    key={option.id}
                    value={option.id}
                    className={({ focus }) =>
                      `relative cursor-default select-none py-2 pl-10 pr-4 transition-colors ${
                        focus ? "bg-teal/10 text-teal-900" : "text-ink"
                      }`
                    }
                  >
                    {({ selected }) => (
                      <>
                        <span className={`block truncate ${selected ? "font-semibold" : "font-normal"}`}>{option.label}</span>
                        {selected ? (
                          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-teal-600">
                            <CheckIcon className="h-5 w-5" aria-hidden="true" />
                          </span>
                        ) : null}
                      </>
                    )}
                  </ListboxOption>
                ))}
              </ListboxOptions>
            </Transition>
          </div>
        </Listbox>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".png,.jpg,.jpeg,.webp,.pdf,.doc,.docx,.txt,.md,.rtf"
        onChange={(event) => setFile(event.target.files?.[0] ?? null)}
        className="hidden"
      />

      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        className="mt-4 flex w-full flex-col items-center gap-1 rounded-xl border border-dashed border-black/20 px-4 py-6 text-sm transition hover:border-teal"
      >
        <DocumentArrowUpIcon className="h-6 w-6 text-ink/40" />
        <span className="font-semibold text-ink">{file ? file.name : "Selecionar arquivo"}</span>
        <span className="text-xs text-ink/55">{file ? "Clique para trocar" : "Até 8 MB"}</span>
      </button>

      <button
        type="button"
        onClick={() => {
          if (file) {
            onImport({ file, llmProvider: selectedLlm.provider, llmModel: selectedLlm.model });
          }
        }}
        disabled={pending || !file}
        className="mt-4 w-full rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-ink/90 disabled:opacity-50"
      >
        {pending ? "Analisando…" : "Analisar e aplicar modelo"}
      </button>
      <p className="mt-2 text-xs text-ink/55">
        Requer a API ativa e <code className="font-mono">{selectedLlm.envHint}</code> configurada no backend.
      </p>
    </PanelShell>
  );
};
