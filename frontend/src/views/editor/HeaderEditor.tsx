import type { HeaderContent } from "@curriculo/shared";
import clsx from "clsx";
import { fieldLabelClass, inputClass, PanelShell } from "./PanelShell";

interface HeaderEditorProps {
  header: HeaderContent;
  onChange: (header: HeaderContent) => void;
}

const fields: Array<{ key: keyof HeaderContent; label: string; type?: string; placeholder?: string; wide?: boolean }> = [
  { key: "fullName", label: "Nome completo", wide: true },
  { key: "role", label: "Cargo desejado", wide: true },
  { key: "email", label: "E-mail", type: "email" },
  { key: "phone", label: "Telefone", type: "tel" },
  { key: "location", label: "Cidade, Estado" },
  { key: "website", label: "Website", type: "url", placeholder: "seusite.com" },
  { key: "linkedIn", label: "LinkedIn", placeholder: "linkedin.com/in/…" },
  { key: "github", label: "GitHub", placeholder: "github.com/…" }
];

export const HeaderEditor = ({ header, onChange }: HeaderEditorProps) => (
  <PanelShell title="Cabeçalho" description="Seus dados de contato no topo do currículo.">
    <div className="grid gap-4 sm:grid-cols-2">
      {fields.map((field) => (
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
      ))}
    </div>
  </PanelShell>
);
