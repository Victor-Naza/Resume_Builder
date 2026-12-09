import { personalDetails, type FontOption, type HeaderContent, type ResumeTheme } from "@curriculo/shared";

export const fontFamilyMap: Record<FontOption, string> = {
  sourceSans: "'Source Sans 3', sans-serif",
  merriweather: "'Merriweather', serif",
  montserrat: "'Montserrat', sans-serif"
};

export const baseThemeStyle = (theme: ResumeTheme): React.CSSProperties => ({
  color: theme.textColor,
  fontFamily: fontFamilyMap[theme.font],
  fontSize: theme.fontSizeLevel === "large" ? 16 : 14,
  lineHeight: theme.spacing === "comfortable" ? 1.5 : 1.35
});

export const sectionGapClass = (theme: ResumeTheme): string =>
  theme.spacing === "comfortable" ? "space-y-4" : "space-y-2";


/** Fontes de titulo usadas por alguns templates (o corpo continua na fonte escolhida em Aparencia). */
export const serifHeading = "'Merriweather', serif";
export const displaySerif = "'Playfair Display', 'Merriweather', serif";

/** Contatos preenchidos, na ordem do cabecalho. */
export const contactValues = (header: HeaderContent): string[] =>
  [
    header.email,
    header.phone,
    header.location,
    ...personalDetails(header).map((detail) => detail.text),
    header.website,
    header.linkedIn,
    header.github
  ].filter(Boolean);

/** Iniciais do nome (ate 2 letras), para o monograma. */
export const initialsOf = (fullName: string): string => {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return "";
  }
  const first = parts[0][0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1][0] ?? "") : "";
  return (first + last).toUpperCase();
};
