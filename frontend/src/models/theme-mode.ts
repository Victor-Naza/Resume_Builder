import { useCallback, useEffect, useState } from "react";

/** Tema da interface. O curriculo em si e sempre claro (e o que vai para o PDF). */
export type ThemeMode = "system" | "light" | "dark";

const STORAGE_KEY = "curriculo:theme";
const CHANGE_EVENT = "curriculo:theme-change";
const darkQuery = () => window.matchMedia("(prefers-color-scheme: dark)");

export const readThemeMode = (): ThemeMode => {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return stored === "light" || stored === "dark" ? stored : "system";
  } catch {
    return "system";
  }
};

const isDark = (mode: ThemeMode) => mode === "dark" || (mode === "system" && darkQuery().matches);

/** Aplica o tema no <html>. A rota /print (PDF) fica sempre clara. */
export const applyThemeMode = (mode: ThemeMode = readThemeMode()) => {
  const dark = !window.location.pathname.startsWith("/print") && isDark(mode);
  document.documentElement.classList.toggle("dark", dark);
};

export const setThemeMode = (mode: ThemeMode) => {
  try {
    if (mode === "system") {
      window.localStorage.removeItem(STORAGE_KEY);
    } else {
      window.localStorage.setItem(STORAGE_KEY, mode);
    }
  } catch {
    // Sem localStorage: vale so ate recarregar.
  }
  applyThemeMode(mode);
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: mode }));
};

/** Chamado uma vez na inicializacao: aplica o tema e acompanha a troca do tema do sistema. */
export const initThemeMode = () => {
  applyThemeMode();
  darkQuery().addEventListener("change", () => applyThemeMode());
  // Outra aba trocou o tema.
  window.addEventListener("storage", (event) => {
    if (event.key === STORAGE_KEY) {
      applyThemeMode();
      window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: readThemeMode() }));
    }
  });
};

export const useThemeMode = (): [ThemeMode, (mode: ThemeMode) => void] => {
  const [mode, setMode] = useState<ThemeMode>(readThemeMode);

  useEffect(() => {
    const sync = () => setMode(readThemeMode());
    window.addEventListener(CHANGE_EVENT, sync);
    return () => window.removeEventListener(CHANGE_EVENT, sync);
  }, []);

  return [mode, useCallback((next: ThemeMode) => setThemeMode(next), [])];
};
