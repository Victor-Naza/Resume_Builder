interface PanelShellProps {
  title: React.ReactNode;
  description?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

/** Moldura comum dos paineis do editor: titulo, descricao opcional e acoes a direita. */
export const PanelShell = ({ title, description, actions, children }: PanelShellProps) => (
  <div className="px-5 py-5 sm:px-6">
    <div className="flex items-start gap-3">
      <div className="min-w-0 flex-1">
        {typeof title === "string" ? <h2 className="font-heading text-xl font-bold text-ink">{title}</h2> : title}
        {description && <p className="mt-1 text-sm text-ink/60">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-1">{actions}</div>}
    </div>
    <div className="mt-5">{children}</div>
  </div>
);

export const fieldLabelClass = "block text-xs font-semibold text-ink/70";
export const inputClass =
  "mt-1 w-full rounded-lg border border-black/15 bg-white px-3 py-2 text-sm font-normal text-ink transition placeholder:text-ink/35 focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20";
export const iconButtonClass =
  "rounded-lg p-1.5 text-ink/55 transition hover:bg-black/5 hover:text-ink disabled:pointer-events-none disabled:opacity-30";
