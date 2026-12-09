import { ArrowDownIcon, ArrowUpIcon, ChevronDownIcon, PlusIcon, TrashIcon, XMarkIcon } from "@heroicons/react/20/solid";
import type { ResumeSection, RewriteKind, SectionItem } from "@curriculo/shared";
import clsx from "clsx";
import { useState } from "react";
import { createEmptyItem, getSectionFieldConfigs } from "../../models/utils/resume-editor";
import { AiRewrite } from "./AiRewrite";
import { fieldLabelClass, iconButtonClass, inputClass, PanelShell } from "./PanelShell";

interface SectionPanelProps {
  section: ResumeSection;
  index: number;
  total: number;
  /** "discrete" para mudancas estruturais (um passo proprio no desfazer). */
  onChange: (next: ResumeSection, kind?: "typing" | "discrete") => void;
  onMove: (delta: -1 | 1) => void;
  onRemove: () => void;
  /** Para a IA ler a vaga salva deste curriculo. */
  resumeId: string;
}

/** Campos de texto longo onde a IA pode sugerir reescritas. */
const rewriteTarget = (type: ResumeSection["type"], key: string): RewriteKind | null => {
  if (type === "summary" && key === "text") {
    return "summary";
  }
  if (type === "experience" && key === "description") {
    return "experience";
  }
  if (type === "projects" && key === "description") {
    return "project";
  }
  return type === "education" && key === "description" ? "generic" : null;
};

const itemSummary = (item: SectionItem): string => {
  const text = Object.values(item.fields)
    .map((value) => value.trim())
    .filter(Boolean)
    .slice(0, 2)
    .join(" · ");

  return text || "Item vazio";
};

const moveInArray = <T,>(list: T[], from: number, to: number): T[] => {
  if (to < 0 || to >= list.length) {
    return list;
  }

  const next = [...list];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next;
};

const CustomFields = ({
  item,
  onFieldsChange
}: {
  item: SectionItem;
  onFieldsChange: (fields: Record<string, string>, kind?: "typing" | "discrete") => void;
}) => {
  const entries = Object.entries(item.fields);

  const renameKey = (oldKey: string, newKey: string) => {
    if (!newKey.trim() || oldKey === newKey || newKey in item.fields) {
      return;
    }

    // Mantem a ordem dos campos ao renomear.
    onFieldsChange(Object.fromEntries(entries.map(([key, value]) => [key === oldKey ? newKey : key, value])));
  };

  return (
    <div className="space-y-3">
      {entries.map(([key, value]) => (
        <div key={key} className="rounded-lg border border-black/10 p-2">
          <div className="flex items-center gap-2">
            <input
              defaultValue={key}
              aria-label="Nome do campo"
              onBlur={(event) => renameKey(key, event.target.value.trim())}
              className="min-w-0 flex-1 rounded-md px-1 py-0.5 text-xs font-semibold text-ink/70 hover:bg-black/5 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal/20"
            />
            <button
              type="button"
              aria-label={`Remover campo ${key}`}
              onClick={() => {
                const { [key]: _removed, ...rest } = item.fields;
                onFieldsChange(rest, "discrete");
              }}
              className={iconButtonClass}
            >
              <XMarkIcon className="h-4 w-4" />
            </button>
          </div>
          <textarea
            value={value}
            rows={2}
            onChange={(event) => onFieldsChange({ ...item.fields, [key]: event.target.value })}
            className={clsx(inputClass, "mt-1")}
          />
        </div>
      ))}
      <button
        type="button"
        onClick={() => {
          let index = entries.length + 1;
          while (`campo_${index}` in item.fields) {
            index += 1;
          }
          onFieldsChange({ ...item.fields, [`campo_${index}`]: "" }, "discrete");
        }}
        className="flex items-center gap-1 text-xs font-semibold text-teal hover:underline"
      >
        <PlusIcon className="h-4 w-4" />
        Novo campo
      </button>
    </div>
  );
};

export const SectionPanel = ({ section, index, total, onChange, onMove, onRemove, resumeId }: SectionPanelProps) => {
  const fieldConfigs = getSectionFieldConfigs(section.type);
  // Itens abertos; com poucos itens, todos comecam abertos.
  const [openIds, setOpenIds] = useState<Set<string>>(
    () => new Set(section.items.length <= 2 ? section.items.map((item) => item.id) : [])
  );

  const toggleItem = (itemId: string) =>
    setOpenIds((current) => {
      const next = new Set(current);
      if (next.has(itemId)) {
        next.delete(itemId);
      } else {
        next.add(itemId);
      }
      return next;
    });

  const updateItem = (itemId: string, fields: Record<string, string>, kind: "typing" | "discrete" = "typing") =>
    onChange(
      { ...section, items: section.items.map((item) => (item.id === itemId ? { ...item, fields } : item)) },
      kind
    );

  const addItem = () => {
    const item = createEmptyItem(section.type);
    onChange({ ...section, items: [...section.items, item] }, "discrete");
    setOpenIds((current) => new Set(current).add(item.id));
  };

  return (
    <PanelShell
      title={
        <input
          value={section.title}
          onChange={(event) => onChange({ ...section, title: event.target.value })}
          aria-label="Título da seção"
          placeholder="Título da seção"
          className="-ml-2 w-full rounded-lg px-2 py-1 font-heading text-xl font-bold text-ink hover:bg-black/5 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal/20"
        />
      }
      actions={
        <>
          <button type="button" onClick={() => onMove(-1)} disabled={index === 0} aria-label="Mover seção para cima" title="Mover para cima" className={iconButtonClass}>
            <ArrowUpIcon className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => onMove(1)} disabled={index === total - 1} aria-label="Mover seção para baixo" title="Mover para baixo" className={iconButtonClass}>
            <ArrowDownIcon className="h-4 w-4" />
          </button>
          <button type="button" onClick={onRemove} aria-label="Remover seção" title="Remover seção" className={clsx(iconButtonClass, "hover:bg-red-50 hover:text-red-700")}>
            <TrashIcon className="h-4 w-4" />
          </button>
        </>
      }
    >
      <ul className="space-y-2">
        {section.items.map((item, itemIndex) => {
          const open = openIds.has(item.id);

          return (
            <li key={item.id} className="rounded-xl border border-black/10 bg-white">
              <div className="flex items-center gap-1 pl-3 pr-1.5">
                <button
                  type="button"
                  onClick={() => toggleItem(item.id)}
                  aria-expanded={open}
                  className="flex min-w-0 flex-1 items-center gap-2 py-2.5 text-left text-sm"
                >
                  <ChevronDownIcon className={clsx("h-4 w-4 shrink-0 text-ink/40 transition", !open && "-rotate-90")} />
                  <span className={clsx("truncate", open ? "font-semibold text-ink" : "text-ink/75")}>{itemSummary(item)}</span>
                </button>
                {section.items.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => onChange({ ...section, items: moveInArray(section.items, itemIndex, itemIndex - 1) }, "discrete")}
                      disabled={itemIndex === 0}
                      aria-label="Mover item para cima"
                      className={iconButtonClass}
                    >
                      <ArrowUpIcon className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onChange({ ...section, items: moveInArray(section.items, itemIndex, itemIndex + 1) }, "discrete")}
                      disabled={itemIndex === section.items.length - 1}
                      aria-label="Mover item para baixo"
                      className={iconButtonClass}
                    >
                      <ArrowDownIcon className="h-3.5 w-3.5" />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => onChange({ ...section, items: section.items.filter((entry) => entry.id !== item.id) }, "discrete")}
                  aria-label="Remover item"
                  className={clsx(iconButtonClass, "hover:bg-red-50 hover:text-red-700")}
                >
                  <TrashIcon className="h-3.5 w-3.5" />
                </button>
              </div>

              {open && (
                <div className="border-t border-black/5 px-3 pb-3 pt-2">
                  {section.type === "custom" ? (
                    <CustomFields item={item} onFieldsChange={(fields, kind) => updateItem(item.id, fields, kind)} />
                  ) : (
                    <div className="grid gap-3 sm:grid-cols-2">
                      {fieldConfigs.map((field) => {
                        const Input = field.multiline ? "textarea" : "input";

                        const rewriteKind = rewriteTarget(section.type, field.key);

                        return (
                          <div key={field.key} className={clsx(field.multiline && "sm:col-span-2")}>
                            <label className={fieldLabelClass}>
                              {field.label}
                              <Input
                                value={item.fields[field.key] ?? ""}
                                rows={field.multiline ? 4 : undefined}
                                onChange={(event) => updateItem(item.id, { ...item.fields, [field.key]: event.target.value })}
                                className={inputClass}
                              />
                            </label>
                            {rewriteKind ? (
                              <AiRewrite
                                text={item.fields[field.key] ?? ""}
                                kind={rewriteKind}
                                context={[item.fields.role, item.fields.company, item.fields.name, item.fields.degree].filter(Boolean).join(" - ")}
                                resumeId={resumeId}
                                onAccept={(text) => updateItem(item.id, { ...item.fields, [field.key]: text }, "discrete")}
                              />
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      <button
        type="button"
        onClick={addItem}
        className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-black/20 py-2.5 text-sm font-semibold text-ink/70 transition hover:border-teal hover:text-teal"
      >
        <PlusIcon className="h-4 w-4" />
        Adicionar item
      </button>

      <fieldset className="mt-8 space-y-3 rounded-xl bg-black/[0.03] p-4">
        <legend className="sr-only">Layout no PDF</legend>
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-ink/50">Layout no PDF</p>
        <label className="flex items-center gap-2 text-sm text-ink/80">
          <input
            type="checkbox"
            checked={Boolean(section.pageBreakBefore)}
            onChange={(event) => onChange({ ...section, pageBreakBefore: event.target.checked }, "discrete")}
            className="h-4 w-4 rounded border-black/30 text-teal focus:ring-teal/30"
          />
          Começar esta seção em uma nova página
        </label>
        <label className={fieldLabelClass}>
          Coluna (templates de duas colunas)
          <select
            value={section.layoutColumn ?? "auto"}
            onChange={(event) =>
              onChange({ ...section, layoutColumn: event.target.value as "auto" | "left" | "right" }, "discrete")
            }
            className={inputClass}
          >
            <option value="auto">Automática</option>
            <option value="left">Esquerda</option>
            <option value="right">Direita</option>
          </select>
        </label>
      </fieldset>
    </PanelShell>
  );
};
