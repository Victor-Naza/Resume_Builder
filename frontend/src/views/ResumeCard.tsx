import { useState } from "react";
import { Link } from "react-router-dom";
import { Menu, MenuButton, MenuItem, MenuItems, MenuSeparator } from "@headlessui/react";
import {
  DocumentDuplicateIcon,
  EllipsisVerticalIcon,
  PencilIcon,
  PencilSquareIcon,
  TrashIcon
} from "@heroicons/react/20/solid";
import type { ResumeDto } from "@curriculo/shared";
import { formatFullDate, formatRelativeTime } from "../models/utils/relative-time";
import { templateOptions } from "../models/utils/resume-editor";
import { ResumeThumbnail } from "./document/ResumeThumbnail";

interface ResumeCardProps {
  resume: ResumeDto;
  onDuplicate: (id: string) => void;
  onDelete: (resume: ResumeDto) => void;
  onRename: (id: string, title: string) => void;
}

const menuItemClass =
  "flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-ink data-[focus]:bg-ink/5";

export const ResumeCard = ({ resume, onDuplicate, onDelete, onRename }: ResumeCardProps) => {
  const [editingTitle, setEditingTitle] = useState<string | null>(null);
  const editUrl = `/app/resumes/${resume.id}/edit`;
  const templateLabel = templateOptions.find((option) => option.id === resume.templateId)?.label ?? resume.templateId;
  const subtitle = [resume.content.header.fullName.trim(), resume.content.header.role.trim()].filter(Boolean).join(" · ");

  const commitRename = () => {
    const next = editingTitle?.trim();
    setEditingTitle(null);

    // O backend exige pelo menos 2 caracteres.
    if (next && next.length >= 2 && next !== resume.title) {
      onRename(resume.id, next);
    }
  };

  return (
    <article
      data-testid="resume-card"
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-ink/10 bg-surface transition focus-within:ring-2 focus-within:ring-teal/40 hover:border-ink/20 hover:shadow-md"
    >
      {/* So a parte de cima da primeira pagina: e o que identifica o curriculo. O clique vem do link do titulo. */}
      <div className="border-b border-ink/10 bg-canvas px-6 pt-5">
        <div className="aspect-[4/3] overflow-hidden rounded-t-md shadow-sm ring-1 ring-black/5">
          <ResumeThumbnail resume={resume} lazy />
        </div>
      </div>

      <div className="flex items-start gap-2 p-4">
        <div className="min-w-0 flex-1">
          {editingTitle === null ? (
            <h3 className="truncate font-heading text-base font-bold text-ink">
              {/* O link cobre o cartao inteiro (after:inset-0); o menu fica por cima. */}
              <Link to={editUrl} className="after:absolute after:inset-0 after:content-[''] focus:outline-none group-hover:underline">
                {resume.title}
              </Link>
            </h3>
          ) : (
            <input
              autoFocus
              value={editingTitle}
              aria-label="Novo nome do currículo"
              onChange={(event) => setEditingTitle(event.target.value)}
              onFocus={(event) => event.target.select()}
              onBlur={commitRename}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  commitRename();
                } else if (event.key === "Escape") {
                  setEditingTitle(null);
                }
              }}
              className="relative z-10 -mx-1.5 w-[calc(100%+0.75rem)] rounded-md border border-teal bg-surface px-1.5 py-0.5 font-heading text-base font-bold text-ink focus:outline-none focus:ring-2 focus:ring-teal/20"
            />
          )}
          {subtitle ? <p className="mt-0.5 truncate text-sm text-ink/65">{subtitle}</p> : null}
          <p className="mt-1.5 text-xs text-ink/55">
            <time dateTime={resume.updatedAt} title={formatFullDate(resume.updatedAt)}>
              Editado {formatRelativeTime(resume.updatedAt)}
            </time>
            {" · "}
            {templateLabel}
          </p>
        </div>

        <Menu as="div" className="relative z-10 shrink-0">
          <MenuButton
            aria-label={`Ações de ${resume.title}`}
            className="rounded-lg p-1.5 text-ink/55 transition hover:bg-ink/5 hover:text-ink data-[open]:bg-ink/5 data-[open]:text-ink"
          >
            <EllipsisVerticalIcon className="h-5 w-5" aria-hidden />
          </MenuButton>
          <MenuItems
            anchor="bottom end"
            className="z-40 mt-1 w-52 rounded-xl border border-ink/10 bg-surface p-1 shadow-lg focus:outline-none"
          >
            <MenuItem>
              <Link to={editUrl} className={menuItemClass}>
                <PencilSquareIcon className="h-4 w-4 text-ink/55" aria-hidden />
                Abrir no editor
              </Link>
            </MenuItem>
            <MenuItem>
              <button type="button" onClick={() => setEditingTitle(resume.title)} className={menuItemClass}>
                <PencilIcon className="h-4 w-4 text-ink/55" aria-hidden />
                Renomear
              </button>
            </MenuItem>
            <MenuItem>
              <button type="button" onClick={() => onDuplicate(resume.id)} className={menuItemClass}>
                <DocumentDuplicateIcon className="h-4 w-4 text-ink/55" aria-hidden />
                Duplicar
              </button>
            </MenuItem>
            <MenuSeparator className="my-1 h-px bg-ink/10" />
            <MenuItem>
              <button type="button" onClick={() => onDelete(resume)} className={`${menuItemClass} text-red-700`}>
                <TrashIcon className="h-4 w-4" aria-hidden />
                Mover para a lixeira
              </button>
            </MenuItem>
          </MenuItems>
        </Menu>
      </div>
    </article>
  );
};
