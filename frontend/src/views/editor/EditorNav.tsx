import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Menu, MenuButton, MenuItem, MenuItems } from "@headlessui/react";
import {
  ArrowUpTrayIcon,
  BriefcaseIcon,
  ClockIcon,
  PaintBrushIcon,
  PlusIcon,
  RectangleGroupIcon,
  ShieldCheckIcon,
  UserCircleIcon
} from "@heroicons/react/20/solid";
import { Bars2Icon } from "@heroicons/react/16/solid";
import type { ResumeSection, SectionType } from "@curriculo/shared";
import clsx from "clsx";
import type { ComponentType, SVGProps } from "react";
import { isSameTarget, type EditorTarget } from "../../models/utils/editor-target";
import { sectionTypeOptions } from "../../models/utils/resume-editor";

type Icon = ComponentType<SVGProps<SVGSVGElement>>;

interface EditorNavProps {
  sections: ResumeSection[];
  selected: EditorTarget;
  onSelect: (target: EditorTarget) => void;
  onAddSection: (type: SectionType) => void;
  onReorderSections: (sections: ResumeSection[]) => void;
  /** "sidebar": coluna lateral (desktop). "bar": faixa horizontal rolavel (telas menores). */
  variant: "sidebar" | "bar";
  /** Problemas e avisos da checagem ATS (badge no item). */
  checkCount?: number;
}

const checkItems: Array<{ target: EditorTarget; label: string; icon: Icon }> = [
  { target: { kind: "ats" }, label: "Checagem ATS", icon: ShieldCheckIcon },
  { target: { kind: "match" }, label: "Comparar com vaga", icon: BriefcaseIcon }
];

const designItems: Array<{ target: EditorTarget; label: string; icon: Icon }> = [
  { target: { kind: "template" }, label: "Template", icon: RectangleGroupIcon },
  { target: { kind: "appearance" }, label: "Aparência", icon: PaintBrushIcon }
];

const toolItems: Array<{ target: EditorTarget; label: string; icon: Icon }> = [
  { target: { kind: "import" }, label: "Importar", icon: ArrowUpTrayIcon },
  { target: { kind: "versions" }, label: "Versões", icon: ClockIcon }
];

const itemClass = (active: boolean) =>
  clsx(
    "flex w-full min-w-0 items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-sm transition",
    active ? "bg-teal/10 font-semibold text-accent" : "text-ink/80 hover:bg-ink/5"
  );

const GroupLabel = ({ children }: { children: string }) => (
  <p className="px-2.5 pb-1 pt-4 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink/45 first:pt-0">
    {children}
  </p>
);

const SortableSectionItem = ({
  section,
  active,
  onSelect
}: {
  section: ResumeSection;
  active: boolean;
  onSelect: () => void;
}) => {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: section.id
  });

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={clsx("group flex items-center", isDragging && "relative z-10 rounded-lg bg-surface shadow-md")}
    >
      <button type="button" onClick={onSelect} className={itemClass(active)} aria-current={active ? "true" : undefined}>
        <span className="truncate">{section.title || "Sem título"}</span>
      </button>
      <button
        type="button"
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label={`Reordenar seção ${section.title}`}
        className="ml-0.5 cursor-grab rounded p-1 text-ink/30 opacity-0 transition hover:text-ink/70 focus:opacity-100 group-hover:opacity-100 active:cursor-grabbing"
      >
        <Bars2Icon className="h-4 w-4" />
      </button>
    </li>
  );
};

const AddSectionMenu = ({ onAdd, compact }: { onAdd: (type: SectionType) => void; compact?: boolean }) => (
  <Menu as="div" className="relative">
    <MenuButton
      className={clsx(
        "flex items-center gap-1.5 rounded-lg text-sm font-semibold text-accent transition hover:bg-teal/10",
        compact ? "whitespace-nowrap px-3 py-1.5" : "w-full px-2.5 py-1.5"
      )}
    >
      <PlusIcon className="h-4 w-4" />
      Adicionar seção
    </MenuButton>
    <MenuItems
      anchor="bottom start"
      className="z-50 mt-1 w-56 rounded-xl bg-surface p-1 text-sm shadow-xl ring-1 ring-ink/5 focus:outline-none"
    >
      {sectionTypeOptions.map((option) => (
        <MenuItem key={option.type}>
          <button
            type="button"
            onClick={() => onAdd(option.type)}
            className="block w-full rounded-lg px-3 py-2 text-left text-ink data-[focus]:bg-teal/10"
          >
            {option.label}
          </button>
        </MenuItem>
      ))}
    </MenuItems>
  </Menu>
);

export const EditorNav = ({ sections, selected, onSelect, onAddSection, onReorderSections, variant, checkCount }: EditorNavProps) => {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) {
      return;
    }

    const from = sections.findIndex((section) => section.id === active.id);
    const to = sections.findIndex((section) => section.id === over.id);
    if (from >= 0 && to >= 0) {
      onReorderSections(arrayMove(sections, from, to));
    }
  };

  const headerTarget: EditorTarget = { kind: "header" };

  if (variant === "bar") {
    const chip = (target: EditorTarget, label: string) => (
      <button
        key={target.kind === "section" ? target.id : target.kind}
        type="button"
        onClick={() => onSelect(target)}
        className={clsx(
          "whitespace-nowrap rounded-full border px-3 py-1.5 text-sm transition",
          isSameTarget(selected, target)
            ? "border-teal bg-teal/10 font-semibold text-accent"
            : "border-ink/10 bg-surface text-ink/80"
        )}
      >
        {label}
      </button>
    );

    return (
      <nav aria-label="Partes do currículo" className="flex gap-2 overflow-x-auto border-b border-ink/10 bg-surface px-4 py-2">
        {chip(headerTarget, "Cabeçalho")}
        {sections.map((section) => chip({ kind: "section", id: section.id }, section.title || "Sem título"))}
        <AddSectionMenu onAdd={onAddSection} compact />
        {[...designItems, ...checkItems, ...toolItems].map((item) => chip(item.target, item.label))}
      </nav>
    );
  }

  return (
    <nav aria-label="Partes do currículo" className="flex flex-col px-2 py-4 text-sm">
      <GroupLabel>Conteúdo</GroupLabel>
      <button
        type="button"
        onClick={() => onSelect(headerTarget)}
        className={itemClass(isSameTarget(selected, headerTarget))}
      >
        <UserCircleIcon className="h-4 w-4 shrink-0 opacity-70" />
        Cabeçalho
      </button>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={sections.map((section) => section.id)} strategy={verticalListSortingStrategy}>
          <ul className="mt-0.5 space-y-0.5">
            {sections.map((section) => (
              <SortableSectionItem
                key={section.id}
                section={section}
                active={isSameTarget(selected, { kind: "section", id: section.id })}
                onSelect={() => onSelect({ kind: "section", id: section.id })}
              />
            ))}
          </ul>
        </SortableContext>
      </DndContext>

      <div className="mt-1">
        <AddSectionMenu onAdd={onAddSection} />
      </div>

      <GroupLabel>Design</GroupLabel>
      {designItems.map(({ target, label, icon: ItemIcon }) => (
        <button key={label} type="button" onClick={() => onSelect(target)} className={itemClass(isSameTarget(selected, target))}>
          <ItemIcon className="h-4 w-4 shrink-0 opacity-70" />
          {label}
        </button>
      ))}

      <GroupLabel>Verificar</GroupLabel>
      {checkItems.map(({ target, label, icon: ItemIcon }) => (
        <button key={label} type="button" onClick={() => onSelect(target)} className={itemClass(isSameTarget(selected, target))}>
          <ItemIcon className="h-4 w-4 shrink-0 opacity-70" />
          <span className="min-w-0 flex-1 truncate text-left">{label}</span>
          {target.kind === "ats" && checkCount ? (
            <span
              aria-label={`${checkCount} pontos a revisar`}
              className="rounded-full bg-amber-100 px-1.5 text-[11px] font-semibold text-amber-800"
            >
              {checkCount}
            </span>
          ) : null}
        </button>
      ))}

      <GroupLabel>Ferramentas</GroupLabel>
      {toolItems.map(({ target, label, icon: ItemIcon }) => (
        <button key={label} type="button" onClick={() => onSelect(target)} className={itemClass(isSameTarget(selected, target))}>
          <ItemIcon className="h-4 w-4 shrink-0 opacity-70" />
          {label}
        </button>
      ))}

      <p className="mt-6 px-2.5 text-[11px] leading-relaxed text-ink/45">
        Atalhos: <kbd className="font-semibold">⌘/Ctrl Z</kbd> desfazer · <kbd className="font-semibold">⌘/Ctrl ⇧ Z</kbd>{" "}
        refazer · <kbd className="font-semibold">⌘/Ctrl S</kbd> salvar
      </p>
    </nav>
  );
};
