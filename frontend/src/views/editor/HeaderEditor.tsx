import {
  brazilianStates,
  formatLocation,
  locationPartsOf,
  type HeaderContent,
  type LocationParts
} from "@curriculo/shared";
import clsx from "clsx";
import { fieldLabelClass, inputClass, PanelShell } from "./PanelShell";

interface HeaderEditorProps {
  header: HeaderContent;
  onChange: (header: HeaderContent) => void;
}

type TextField = { key: keyof HeaderContent; label: string; type?: string; placeholder?: string; wide?: boolean };

const contactFields: TextField[] = [
  { key: "fullName", label: "Nome completo", wide: true },
  { key: "role", label: "Cargo desejado", wide: true },
  { key: "email", label: "E-mail", type: "email" },
  { key: "phone", label: "Telefone", type: "tel" }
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
  // Textos antigos ou vindos da importacao ("Rua X - Bairro Y, CE") aparecem ja separados.
  const parts = locationPartsOf(header);
  const display = header.location.trim();

  const setPart = (key: keyof LocationParts, value: string) => {
    const next = { ...parts, [key]: value };
    onChange({ ...header, ...next, location: formatLocation(next) });
  };

  const renderField = (field: TextField) => (
    <label key={field.key} className={clsx(fieldLabelClass, field.wide && "sm:col-span-2")}>
      {field.label}
      <input
        type={field.type ?? "text"}
        value={header[field.key]}
        placeholder={field.placeholder}
        onChange={(event) => onChange({ ...header, [field.key]: event.target.value })}
        className={inputClass}
      />
    </label>
  );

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

      <div className="mt-6 grid gap-4 sm:grid-cols-2">{linkFields.map(renderField)}</div>
    </PanelShell>
  );
};
