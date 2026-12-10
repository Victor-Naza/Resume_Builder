import { Link } from "react-router-dom";
import { ThemeMenu } from "./ThemeMenu";

interface AuthPageShellProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footerText: string;
  footerLinkText: string;
  footerTo: string;
}

export const AuthPageShell = ({
  title,
  subtitle,
  children,
  footerText,
  footerLinkText,
  footerTo
}: AuthPageShellProps) => {
  return (
    <main className="relative grid min-h-screen place-items-center bg-canvas px-4 py-8 font-body">
      {/* O ThemeMenu ja e "relative"; posicionado por fora para nao virar item da grade centralizada. */}
      <div className="absolute right-4 top-4">
        <ThemeMenu />
      </div>
      <section className="w-full max-w-lg rounded-2xl border border-ink/10 bg-surface p-8 shadow-sm">
        <h1 className="font-heading text-3xl font-bold text-ink">{title}</h1>
        <p className="mt-1 text-sm text-ink/70">{subtitle}</p>
        <div className="mt-6">{children}</div>
        <p className="mt-5 text-sm text-ink/70">
          {footerText} <Link to={footerTo} className="font-semibold text-accent">{footerLinkText}</Link>
        </p>
      </section>
    </main>
  );
};

