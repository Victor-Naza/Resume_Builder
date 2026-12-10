import {
  brazilianStates,
  formatLocation,
  locationPartsOf,
  type HeaderContent,
  type LocationParts
} from "@curriculo/shared";
import clsx from "clsx";
import { useState } from "react";
import { applyMask, displayMasked, maskWarning, type MaskKind } from "../../models/utils/input-masks";
import { fieldLabelClass, inputClass, PanelShell } from "./PanelShell";

interface HeaderEditorProps {
  header: HeaderContent;
  onChange: (header: HeaderContent) => void;
}

type TextField = {
  key: keyof HeaderContent;
  label: string;
  type?: string;
  placeholder?: string;
  wide?: boolean;
  /** Sugestoes em lista (datalist): ajudam a preencher, mas aceitam qualquer texto. */
  options?: string[];
  inputMode?: "numeric" | "tel" | "text";
  /** Formata enquanto digita e avisa se ficar incompleto. */
  mask?: MaskKind;
  autoComplete?: string;
  maxLength?: number;
};

const contactFields: TextField[] = [
  { key: "fullName", label: "Nome completo", placeholder: "Ex.: Maria Oliveira Santos", wide: true },
  { key: "role", label: "Cargo desejado", placeholder: "Ex.: Assistente administrativo(a)", wide: true },
  { key: "email", label: "E-mail", type: "email", placeholder: "Ex.: maria.santos@email.com" },
  { key: "phone", label: "Telefone", type: "tel", placeholder: "Ex.: (85) 99999-0000", mask: "phone", inputMode: "tel", autoComplete: "tel" }
];

const personalFields: TextField[] = [
  {
    key: "birthDate",
    label: "Data de nascimento",
    placeholder: "dd/mm/aaaa",
    inputMode: "numeric",
    mask: "date",
    autoComplete: "bday",
    maxLength: 10
  },
  { key: "nationality", label: "Nacionalidade", placeholder: "Ex.: Brasileira", options: ["Brasileira", "Brasileiro"] },
  { key: "driverLicense", label: "CNH (categoria)", placeholder: "Ex.: B", options: ["A", "B", "A e B", "C", "D", "E"] },
  {
    key: "maritalStatus",
    label: "Estado civil",
    placeholder: "Ex.: Solteiro(a)",
    options: ["Solteiro(a)", "Casado(a)", "União estável", "Divorciado(a)", "Viúvo(a)"]
  }
];

const linkFields: TextField[] = [
  { key: "website", label: "Website", type: "url", placeholder: "seusite.com" },
  { key: "linkedIn", label: "LinkedIn", placeholder: "linkedin.com/in/…" },
  { key: "github", label: "GitHub", placeholder: "github.com/…" }
];

const addressFields: Array<{ key: keyof LocationParts; label: string; placeholder: string; wide?: boolean }> = [
  { key: "city", label: "Cidade", placeholder: "Ex.: Caxias do Sul" },
  { key: "neighborhood", label: "Bairro (opcional)", placeholder: "Ex.: Centro" },
  { key: "street", label: "Rua e número (opcional)", placeholder: "Ex.: Rua das Flores, 120", wide: true }
];

export const HeaderEditor = ({ header, onChange }: HeaderEditorProps) => {
  // O aviso de formato so aparece depois de sair do campo, para nao incomodar durante a digitacao.
  const [blurred, setBlurred] = useState<Set<keyof HeaderContent>>(() => new Set());
  // Textos antigos ou vindos da importacao ("Rua X - Bairro Y, CE") aparecem ja separados.
  const parts = locationPartsOf(header);
  const display = header.location.trim();

  const setPart = (key: keyof LocationParts, value: string) => {
    const next = { ...parts, [key]: value };
    onChange({ ...header, ...next, location: formatLocation(next) });
  };

  const renderField = (field: TextField) => {
    const stored = header[field.key] ?? "";
    const value = field.mask ? displayMasked(field.mask, stored) : stored;
    const warning = field.mask && blurred.has(field.key) ? maskWarning(field.mask, value) : null;
    const warningId = `header-${field.key}-warning`;

    return (
    <label key={field.key} className={clsx(fieldLabelClass, field.wide && "sm:col-span-2")}>
      {field.label}
      <input
        type={field.type ?? "text"}
        value={value}
        placeholder={field.placeholder}
        inputMode={field.inputMode}
        autoComplete={field.autoComplete}
        maxLength={field.maxLength}
        list={field.options ? `header-${field.key}-options` : undefined}
        aria-invalid={warning ? true : undefined}
        aria-describedby={warning ? warningId : undefined}
        onChange={(event) =>
          onChange({
            ...header,
            [field.key]: field.mask ? applyMask(field.mask, event.target.value, stored) : event.target.value
          })
        }
        onFocus={() => setBlurred((current) => {
          const next = new Set(current);
          next.delete(field.key);
          return next;
        })}
        onBlur={() => field.mask && setBlurred((current) => new Set(current).add(field.key))}
        className={clsx(inputClass, warning && "border-amber-700/60")}
      />
      {warning ? (
        <span id={warningId} className="mt-1 block text-xs font-normal text-amber-800">
          {warning}
        </span>
      ) : null}
      {field.options ? (
        <datalist id={`header-${field.key}-options`}>
          {field.options.map((option) => (
            <option key={option} value={option} />
          ))}
        </datalist>
      ) : null}
    </label>
    );
  };

  return (
    <PanelShell title="Cabeçalho" description="Seus dados de contato no topo do currículo.">
      <div className="grid gap-4 sm:grid-cols-2">{contactFields.map(renderField)}</div>

      <fieldset className="mt-6">
        <legend className="text-sm font-semibold text-ink">Endereço</legend>
        <p className="mt-0.5 text-xs text-ink/55">
          Cidade e estado costumam bastar. Rua e número são opcionais: só inclua se a vaga pedir.
        </p>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <label className={fieldLabelClass}>
            {addressFields[0].label}
            <input
              value={parts.city}
              placeholder={addressFields[0].placeholder}
              onChange={(event) => setPart("city", event.target.value)}
              className={inputClass}
            />
          </label>
          <label className={fieldLabelClass}>
            Estado
            <select value={parts.state} onChange={(event) => setPart("state", event.target.value)} className={inputClass}>
              <option value="">—</option>
              {brazilianStates.map(([code, name]) => (
                <option key={code} value={code}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          {addressFields.slice(1).map((field) => (
            <label key={field.key} className={clsx(fieldLabelClass, "sm:col-span-2")}>
              {field.label}
              <input
                value={parts[field.key]}
                placeholder={field.placeholder}
                onChange={(event) => setPart(field.key, event.target.value)}
                className={inputClass}
              />
            </label>
          ))}
        </div>
        {display ? (
          <p className="mt-2 text-xs text-ink/55" data-testid="location-preview">
            No currículo: <span className="font-medium text-ink/80">{display}</span>
          </p>
        ) : null}
      </fieldset>

      <fieldset className="mt-6">
        <legend className="text-sm font-semibold text-ink">Dados pessoais (opcional)</legend>
        <p className="mt-0.5 text-xs text-ink/55">
          Muitas empresas não pedem esses dados. Preencha só se a vaga pedir; os vazios não aparecem no currículo.
        </p>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">{personalFields.map(renderField)}</div>
      </fieldset>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">{linkFields.map(renderField)}</div>
    </PanelShell>
  );
};
