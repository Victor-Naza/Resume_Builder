import { Menu, MenuButton, MenuItem, MenuItems } from "@headlessui/react";
import { CheckIcon, ComputerDesktopIcon, MoonIcon, SunIcon } from "@heroicons/react/20/solid";
import clsx from "clsx";
import { type ThemeMode, useThemeMode } from "../../models/theme-mode";

const options: Array<{ id: ThemeMode; label: string; icon: typeof SunIcon }> = [
  { id: "system", label: "Igual ao sistema", icon: ComputerDesktopIcon },
  { id: "light", label: "Claro", icon: SunIcon },
  { id: "dark", label: "Escuro", icon: MoonIcon }
];

/** Escolha do tema da interface (o curriculo continua claro). */
export const ThemeMenu = ({ className }: { className?: string }) => {
  const [mode, setMode] = useThemeMode();
  const current = options.find((option) => option.id === mode) ?? options[0];
  const CurrentIcon = current.icon;

  return (
    <Menu as="div" className={clsx("relative", className)}>
      <MenuButton
        aria-label={`Tema: ${current.label}`}
        title={`Tema: ${current.label}`}
        className="rounded-lg p-2 text-ink/60 transition hover:bg-ink/5 hover:text-ink"
      >
        <CurrentIcon className="h-5 w-5" aria-hidden />
      </MenuButton>
      <MenuItems
        anchor="bottom end"
        className="z-50 mt-1 w-48 rounded-xl border border-ink/10 bg-surface p-1 shadow-lg focus:outline-none"
      >
        {options.map((option) => (
          <MenuItem key={option.id}>
            <button
              type="button"
              onClick={() => setMode(option.id)}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-ink data-[focus]:bg-ink/5"
            >
              <option.icon className="h-4 w-4 text-ink/60" aria-hidden />
              <span className="flex-1">{option.label}</span>
              {option.id === mode ? <CheckIcon className="h-4 w-4 text-accent" aria-hidden /> : null}
            </button>
          </MenuItem>
        ))}
      </MenuItems>
    </Menu>
  );
};
