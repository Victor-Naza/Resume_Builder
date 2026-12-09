import { Fragment, useEffect, useRef, useState } from "react";
import { Listbox, ListboxButton, ListboxOption, ListboxOptions, Transition } from "@headlessui/react";
import { CheckIcon, ChevronDownIcon, DocumentArrowUpIcon } from "@heroicons/react/20/solid";
import type { LlmProviderId } from "@curriculo/shared";
import clsx from "clsx";
import { providerLabels, useAiProviders } from "../../models/ai";
import type { ImportSourceInput } from "../../models/use-import-analysis";
import { isResumeJsonFile } from "../../models/utils/resume-json";
import { fieldLabelClass, inputClass } from "../editor/PanelShell";

const AI_ACCEPT = ".png,.jpg,.jpeg,.webp,.pdf,.doc,.docx,.txt,.md,.rtf,.json";

interface ImportSourceProps {
  pending: boolean;
  onSubmit: (input: ImportSourceInput) => void;
  /** Modo inicial: arquivo ou texto colado. */
  initialMode?: "file" | "text";
  submitLabel?: string;
}

/** Origem da importacao: arquivo (print, PDF, DOCX, backup .json) ou texto colado (ex.: perfil do LinkedIn). */
export const ImportSource = ({ pending, onSubmit, initialMode = "file", submitLabel = "Analisar" }: ImportSourceProps) => {
  const { configured, isLoading } = useAiProviders();
  const [mode, setMode] = useState<"file" | "text">(initialMode);
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState("");
  const [provider, setProvider] = useState<LlmProviderId | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const aiAvailable = configured.length > 0;
  const isJson = file ? isResumeJsonFile(file) : false;

  useEffect(() => {
    if (!provider && configured.length) {
      setProvider(configured[0].id);
    }
  }, [configured, provider]);

  useEffect(() => setMode(initialMode), [initialMode]);

  const needsAi = mode === "text" || (file !== null && !isJson);
  const ready = mode === "file" ? Boolean(file) && (isJson || aiAvailable) : text.trim().length >= 40 && aiAvailable;

  return (
    <div className="space-y-4">
      <div role="tablist" aria-label="Origem" className="inline-flex rounded-lg bg-black/5 p-0.5">
        {(["file", "text"] as const).map((value) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={mode === value}
            onClick={() => setMode(value)}
            className={clsx("rounded-md px-3 py-1.5 text-sm font-semibold transition", mode === value ? "bg-white text-ink shadow-sm" : "text-ink/60")}
          >
            {value === "file" ? "Arquivo" : "Colar texto"}
          </button>
        ))}
      </div>

      {mode === "file" ? (
        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept={AI_ACCEPT}
            onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            className="hidden"
            data-testid="import-file-input"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex w-full flex-col items-center gap-1 rounded-xl border border-dashed border-black/20 px-4 py-6 text-sm transition hover:border-teal"
          >
            <DocumentArrowUpIcon className="h-6 w-6 text-ink/40" />
            <span className="font-semibold text-ink">{file ? file.name : "Selecionar arquivo"}</span>
            <span className="text-xs text-ink/55">
              {file ? "Clique para trocar" : "Print, PDF, DOCX ou TXT (até 8 MB). Backup .json deste app entra sem IA."}
            </span>
          </button>
        </div>
      ) : (
        <label className={fieldLabelClass}>
          Texto do currículo ou do perfil do LinkedIn
          <textarea
            value={text}
            onChange={(event) => setText(event.target.value)}
            rows={9}
            placeholder="No LinkedIn: abra seu perfil, selecione o conteúdo (Sobre, Experiência, Formação…), copie e cole aqui."
            className={inputClass}
          />
        </label>
      )}

      {needsAi && aiAvailable && provider ? (
        <div className="flex flex-col gap-1">
          <span className={fieldLabelClass}>Modelo de IA</span>
          <Listbox value={provider} onChange={setProvider}>
            <div className="relative">
              <ListboxButton className="relative w-full cursor-default rounded-full border border-black/15 bg-white py-2 pl-4 pr-10 text-left text-sm transition-all focus:outline-none focus:ring-2 focus:ring-teal/50">
                <span className="block truncate">
                  {providerLabels[provider]} · {configured.find((item) => item.id === provider)?.model}
                </span>
                <span className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-2">
                  <ChevronDownIcon className="h-5 w-5 text-gray-400" aria-hidden="true" />
                </span>
              </ListboxButton>
              <Transition as={Fragment} leave="transition ease-in duration-100" leaveFrom="opacity-100" leaveTo="opacity-0">
                <ListboxOptions className="absolute z-50 mt-1 max-h-60 w-full overflow-auto rounded-2xl bg-white py-1 text-sm shadow-xl ring-1 ring-black/5 focus:outline-none">
                  {configured.map((option) => (
                    <ListboxOption
                      key={option.id}
                      value={option.id}
                      className={({ focus }) => `relative cursor-default select-none py-2 pl-10 pr-4 ${focus ? "bg-teal/10 text-teal-900" : "text-ink"}`}
                    >
                      {({ selected }) => (
                        <>
                          <span className={`block truncate ${selected ? "font-semibold" : "font-normal"}`}>
                            {providerLabels[option.id]} · {option.model}
                          </span>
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
      ) : null}

      {needsAi && !aiAvailable && !isLoading ? (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900" role="note">
          A IA não está configurada no servidor (<code className="font-mono">GEMINI_API_KEY</code> ou{" "}
          <code className="font-mono">OPENAI_API_KEY</code> no <code className="font-mono">backend/.env</code>). Sem ela, só dá para
          importar um backup <code className="font-mono">.json</code> exportado por este app.
        </p>
      ) : null}

      <button
        type="button"
        onClick={() => onSubmit({ file: mode === "file" ? file ?? undefined : undefined, text: mode === "text" ? text : undefined, provider })}
        disabled={pending || !ready}
        className="w-full rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-ink/90 disabled:opacity-50"
      >
        {pending ? (isJson ? "Lendo…" : "Analisando com IA…") : submitLabel}
      </button>
      <p className="text-xs text-ink/55">Nada é alterado até você revisar e aplicar.</p>
    </div>
  );
};
