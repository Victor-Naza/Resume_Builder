/** Cor definida por variavel CSS (ver styles.css), com suporte a opacidade (ex.: text-ink/60). */
const cssVar = (name) => `rgb(var(--c-${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  // A classe "dark" no <html> e controlada pelo seletor de tema (models/theme-mode.ts).
  darkMode: "class",
  theme: {
    extend: {
      fontFamily: {
        heading: ["'Space Grotesk'", "sans-serif"],
        body: ["'Manrope'", "sans-serif"]
      },
      colors: {
        /** Texto principal; com opacidade vira texto secundario, bordas e fundos sutis. */
        ink: cssVar("ink"),
        /** Paineis, cartoes e campos. */
        surface: cssVar("surface"),
        /** Fundo da aplicacao (atras dos paineis). */
        canvas: cssVar("canvas"),
        /** Fundo levemente destacado dentro de um painel. */
        subtle: cssVar("subtle"),
        /** Cor de acao (botoes, selecao). Unica cor da interface: o resto e neutro. */
        teal: { DEFAULT: cssVar("teal") },
        /** Texto e icones na cor de acao (mais claro no modo escuro, para manter o contraste). */
        accent: cssVar("accent"),
        // Estados (erro, sucesso, aviso): os tons claros e os de texto se ajustam ao modo escuro.
        red: { 50: cssVar("red-50"), 100: cssVar("red-100"), 600: cssVar("red-600"), 700: cssVar("red-700") },
        emerald: {
          50: cssVar("emerald-50"),
          100: cssVar("emerald-100"),
          700: cssVar("emerald-700"),
          800: cssVar("emerald-800"),
          900: cssVar("emerald-900")
        },
        amber: {
          50: cssVar("amber-50"),
          100: cssVar("amber-100"),
          700: cssVar("amber-700"),
          800: cssVar("amber-800"),
          900: cssVar("amber-900")
        }
      },
      boxShadow: {
        glow: "0 10px 40px rgba(11,122,127,0.16)"
      }
    }
  },
  plugins: []
};
