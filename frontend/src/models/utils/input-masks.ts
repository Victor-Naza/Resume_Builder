/** Mascaras de digitacao (data dd/mm/aaaa e telefone brasileiro) e validacao para avisos no editor. */

export type MaskKind = "date" | "phone";

export const digitsOf = (value: string): string => value.replace(/\D/g, "");

/** "22102006" -> "22/10/2006" (formata conforme digita). */
export const maskDate = (value: string): string => {
  const digits = digitsOf(value).slice(0, 8);
  if (digits.length <= 2) {
    return digits;
  }
  if (digits.length <= 4) {
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  }
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
};

/** Numero internacional (+...) fica como foi digitado. */
const isInternational = (value: string): boolean => value.trim().startsWith("+");

/** "85999990000" -> "(85) 99999-0000"; fixo com 10 digitos -> "(85) 3333-0000". */
export const maskPhone = (value: string): string => {
  if (isInternational(value)) {
    return value;
  }
  const digits = digitsOf(value).slice(0, 11);
  if (!digits) {
    return "";
  }
  if (digits.length <= 2) {
    return `(${digits}`;
  }
  const ddd = `(${digits.slice(0, 2)}) `;
  if (digits.length <= 6) {
    return ddd + digits.slice(2);
  }
  if (digits.length <= 10) {
    return `${ddd}${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `${ddd}${digits.slice(2, 7)}-${digits.slice(7)}`;
};

const masks: Record<MaskKind, (value: string) => string> = { date: maskDate, phone: maskPhone };

/** Valor como aparece no campo (o salvo pode ter vindo sem formato, ex. da importacao). */
export const displayMasked = (kind: MaskKind, value: string): string => {
  if (kind === "phone" && (isInternational(value) || /[a-z]/i.test(value))) {
    return value;
  }
  // So reformata o que e so numero e pontuacao; texto livre antigo fica como esta.
  return /^[\d\s()/.-]*$/.test(value) ? masks[kind](value) : value;
};

/**
 * Aplica a mascara a cada digitacao. Apagar um separador ("/", ")", "-") apaga tambem o digito
 * anterior: sem isso a mascara recolocaria o separador e o backspace pareceria travado.
 */
export const applyMask = (kind: MaskKind, next: string, previous: string): string => {
  if (kind === "phone" && isInternational(next)) {
    return next;
  }
  let digits = digitsOf(next);
  const shown = displayMasked(kind, previous);
  if (next.length < shown.length && digits === digitsOf(shown)) {
    digits = digits.slice(0, -1);
  }
  return masks[kind](digits);
};

/** dd/mm/aaaa existente, entre 1900 e hoje. */
export const isValidDate = (value: string): boolean => {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value.trim());
  if (!match) {
    return false;
  }
  const [day, month, year] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(year, month - 1, day);
  const exists = date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
  return exists && year >= 1900 && date <= new Date();
};

export const isValidPhone = (value: string): boolean => {
  if (isInternational(value)) {
    return digitsOf(value).length >= 8;
  }
  const length = digitsOf(value).length;
  return length === 10 || length === 11;
};

/** Aviso para o campo preenchido de forma incompleta ou invalida; vazio e valido (campos opcionais). */
export const maskWarning = (kind: MaskKind, value: string): string | null => {
  if (!value.trim()) {
    return null;
  }
  if (kind === "date") {
    return isValidDate(value) ? null : "Data incompleta ou inválida. Use dd/mm/aaaa.";
  }
  return isValidPhone(value) ? null : "Telefone incompleto. Use DDD + número, ex.: (85) 99999-0000.";
};
