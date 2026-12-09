import { Listbox, ListboxButton, ListboxOption, ListboxOptions, Transition } from "@headlessui/react";
import { CheckIcon, ChevronDownIcon } from "@heroicons/react/20/solid";
import { Fragment } from "react";
import type { FontOption, ResumeTheme, SpacingOption } from "@curriculo/shared";
import { fieldLabelClass, PanelShell } from "./PanelShell";

interface ThemePanelProps {
  theme: ResumeTheme;
  onChange: (theme: ResumeTheme) => void;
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

export const ThemePanel = ({ theme, onChange }: ThemePanelProps) => (
  <PanelShell title="Aparência" description="Cores e tipografia do currículo.">
    <p className="mb-3 text-xs font-semibold uppercase tracking-[0.08em] text-ink/50">Cores</p>
    <div className="grid gap-4 sm:grid-cols-3">
      <ColorField label="Primária" value={theme.primaryColor} onChange={(primaryColor) => onChange({ ...theme, primaryColor })} />
      <ColorField label="Secundária" value={theme.secondaryColor} onChange={(secondaryColor) => onChange({ ...theme, secondaryColor })} />
      <ColorField label="Texto" value={theme.textColor} onChange={(textColor) => onChange({ ...theme, textColor })} />
    </div>

    <p className="mb-3 mt-8 text-xs font-semibold uppercase tracking-[0.08em] text-ink/50">Tipografia</p>
    <div className="grid gap-4">
      <CustomSelect label="Fonte" value={theme.font} options={fontOptions} onChange={(font) => onChange({ ...theme, font })} />
      <CustomSelect
        label="Espaçamento"
        value={theme.spacing}
        options={spacingOptions}
        onChange={(spacing) => onChange({ ...theme, spacing })}
      />
      <CustomSelect
        label="Tamanho"
        value={theme.fontSizeLevel}
        options={fontSizeOptions}
        onChange={(fontSizeLevel) => onChange({ ...theme, fontSizeLevel })}
      />
    </div>
  </PanelShell>
);
