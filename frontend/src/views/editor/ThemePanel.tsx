import { Listbox, ListboxButton, ListboxOption, ListboxOptions, Transition } from "@headlessui/react";
import { CheckIcon, ChevronDownIcon } from "@heroicons/react/20/solid";
import { Fragment } from "react";
import {
  CONTENT_SCALE_MAX,
  CONTENT_SCALE_MIN,
  pageFormatOptions,
  pageMarginOptions,
  type FontOption,
  type ResumeTheme,
  type SpacingOption
} from "@curriculo/shared";
import clsx from "clsx";
import type { ChangeKind } from "../../models/utils/use-undoable";
import { PAGE_MARGINS, PAGE_SIZES } from "../document/page-settings";
import { fieldLabelClass, PanelShell } from "./PanelShell";

interface ThemePanelProps {
  theme: ResumeTheme;
  /** "discrete" para escolhas pontuais (um passo de desfazer cada); "typing" agrupa (ex.: arrastar o controle). */
  onChange: (theme: ResumeTheme, kind?: ChangeKind) => void;
  /** Paginas que o curriculo ocupa hoje. */
  pageCount?: number;
  /** Reduz a escala ate caber em uma pagina. */
  onFitOnePage?: () => void;
}

interface SelectOption<T extends string> {
  id: T;
  name: string;
}

// Componente auxiliar para evitar repetição de código nos Selects
const CustomSelect = <T extends string>({
  label,
  value,
  options,
  onChange
}: {
  label: string;
  value: T;
  options: Array<SelectOption<T>>;
  onChange: (value: T) => void;
}) => {
  const selectedName = options.find((option) => option.id === value)?.name ?? value;

  return (
    <div className="flex flex-col gap-1">
      <span className={fieldLabelClass}>{label}</span>
      <Listbox value={value} onChange={onChange}>
        <div className="relative">
          <ListboxButton className="relative w-full cursor-default rounded-full border border-black/15 bg-white py-2 pl-4 pr-10 text-left text-sm transition-all focus:outline-none focus:ring-2 focus:ring-teal/50">
            <span className="block truncate">{selectedName}</span>
            <span className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-2">
              <ChevronDownIcon className="h-5 w-5 text-gray-400" aria-hidden="true" />
            </span>
          </ListboxButton>

          <Transition as={Fragment} leave="transition ease-in duration-100" leaveFrom="opacity-100" leaveTo="opacity-0">
            <ListboxOptions className="absolute z-50 mt-1 max-h-60 w-full overflow-auto rounded-2xl bg-white py-1 text-sm shadow-xl ring-1 ring-black/5 focus:outline-none">
              {options.map((option) => (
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
                      <span className={`block truncate ${selected ? "font-semibold" : "font-normal"}`}>{option.name}</span>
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
  );
};

const ColorField = ({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) => (
  <label className={fieldLabelClass}>
    {label}
    <span className="mt-1 flex items-center gap-2 rounded-full border border-black/15 bg-white py-1 pl-1 pr-3">
      <input
        className="h-7 w-7 cursor-pointer rounded-full border-0 bg-transparent p-0"
        type="color"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      <span className="font-mono text-xs uppercase text-ink/70">{value}</span>
    </span>
  </label>
);

/** Grupo de botoes de escolha unica (poucas opcoes, todas visiveis). */
const Segmented = <T extends string>({
  label,
  value,
  options,
  onChange
}: {
  label: string;
  value: T;
  options: Array<SelectOption<T>>;
  onChange: (value: T) => void;
}) => (
  <div className="flex flex-col gap-1">
    <span className={fieldLabelClass} id={`segmented-${label}`}>
      {label}
    </span>
    <div role="radiogroup" aria-labelledby={`segmented-${label}`} className="flex rounded-full border border-black/15 bg-white p-0.5">
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          role="radio"
          aria-checked={value === option.id}
          onClick={() => onChange(option.id)}
          className={clsx(
            "min-w-0 flex-1 truncate rounded-full px-2 py-1.5 text-xs font-semibold transition",
            value === option.id ? "bg-teal text-white" : "text-ink/70 hover:bg-black/5"
          )}
        >
          {option.name}
        </button>
      ))}
    </div>
  </div>
);

const formatOptions = pageFormatOptions.map((id) => ({ id, name: PAGE_SIZES[id].label }));
const marginOptions = pageMarginOptions.map((id) => ({ id, name: PAGE_MARGINS[id].label }));

const fontOptions: Array<SelectOption<FontOption>> = [
  { id: "sourceSans", name: "Source Sans" },
  { id: "merriweather", name: "Merriweather" },
  { id: "montserrat", name: "Montserrat" }
];

const spacingOptions: Array<SelectOption<SpacingOption>> = [
  { id: "compact", name: "Compacto" },
  { id: "comfortable", name: "Confortável" }
];

const fontSizeOptions: Array<SelectOption<ResumeTheme["fontSizeLevel"]>> = [
  { id: "normal", name: "Normal" },
  { id: "large", name: "Grande" }
];

export const ThemePanel = ({ theme, onChange, pageCount, onFitOnePage }: ThemePanelProps) => {
  const scalePercent = Math.round((theme.contentScale ?? 1) * 100);

  return (
    <PanelShell title="Aparência" description="Página, cores e tipografia do currículo.">
      <p className="mb-3 text-xs font-semibold uppercase tracking-[0.08em] text-ink/50">Página</p>
      <div className="grid gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Segmented
            label="Papel"
            value={theme.pageFormat ?? "a4"}
            options={formatOptions}
            onChange={(pageFormat) => onChange({ ...theme, pageFormat }, "discrete")}
          />
          <Segmented
            label="Margens"
            value={theme.pageMargin ?? "normal"}
            options={marginOptions}
            onChange={(pageMargin) => onChange({ ...theme, pageMargin }, "discrete")}
          />
        </div>

        <label className={fieldLabelClass}>
          <span className="flex items-center justify-between">
            Escala do conteúdo
            <span className="font-mono text-xs text-ink/70">{scalePercent}%</span>
          </span>
          <input
            type="range"
            min={Math.round(CONTENT_SCALE_MIN * 100)}
            max={Math.round(CONTENT_SCALE_MAX * 100)}
            step={1}
            value={scalePercent}
            onChange={(event) => onChange({ ...theme, contentScale: Number(event.target.value) / 100 })}
            className="mt-2 w-full accent-teal"
          />
        </label>

        <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-slate-50 px-3 py-2 text-xs text-ink/70">
          <span className="mr-auto" data-testid="theme-page-count">
            {pageCount === undefined ? "Calculando páginas…" : `Ocupa ${pageCount} ${pageCount === 1 ? "página" : "páginas"}.`}
          </span>
          {scalePercent !== 100 ? (
            <button
              type="button"
              onClick={() => onChange({ ...theme, contentScale: 1 }, "discrete")}
              className="rounded-full border border-black/15 bg-white px-3 py-1 font-semibold text-ink"
            >
              Voltar a 100%
            </button>
          ) : null}
          {onFitOnePage && pageCount !== undefined && pageCount > 1 ? (
            <button
              type="button"
              onClick={onFitOnePage}
              className="rounded-full bg-teal px-3 py-1 font-semibold text-white"
            >
              Ajustar a 1 página
            </button>
          ) : null}
        </div>
      </div>

      <p className="mb-3 mt-8 text-xs font-semibold uppercase tracking-[0.08em] text-ink/50">Cores</p>
      <div className="grid gap-4 sm:grid-cols-3">
        <ColorField label="Primária" value={theme.primaryColor} onChange={(primaryColor) => onChange({ ...theme, primaryColor })} />
        <ColorField label="Secundária" value={theme.secondaryColor} onChange={(secondaryColor) => onChange({ ...theme, secondaryColor })} />
        <ColorField label="Texto" value={theme.textColor} onChange={(textColor) => onChange({ ...theme, textColor })} />
      </div>

      <p className="mb-3 mt-8 text-xs font-semibold uppercase tracking-[0.08em] text-ink/50">Tipografia</p>
      <div className="grid gap-4">
        <CustomSelect label="Fonte" value={theme.font} options={fontOptions} onChange={(font) => onChange({ ...theme, font }, "discrete")} />
        <CustomSelect
          label="Espaçamento"
          value={theme.spacing}
          options={spacingOptions}
          onChange={(spacing) => onChange({ ...theme, spacing }, "discrete")}
        />
        <CustomSelect
          label="Tamanho"
          value={theme.fontSizeLevel}
          options={fontSizeOptions}
          onChange={(fontSizeLevel) => onChange({ ...theme, fontSizeLevel }, "discrete")}
        />
      </div>
    </PanelShell>
  );
};
