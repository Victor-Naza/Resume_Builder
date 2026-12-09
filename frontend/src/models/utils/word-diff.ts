export interface DiffPart {
  type: "same" | "add" | "del";
  text: string;
}

/** Palavras e espacos (incluindo quebras de linha) como tokens separados. */
const tokenize = (text: string): string[] => text.match(/\s+|[^\s]+/g) ?? [];

/**
 * Diff por palavras (LCS). Textos de curriculo sao curtos (ate ~4000 caracteres), entao a tabela
 * quadratica e pequena; acima do limite, mostra so "removido tudo / adicionado tudo".
 */
export const diffWords = (before: string, after: string): DiffPart[] => {
  const a = tokenize(before);
  const b = tokenize(after);

  if (a.length * b.length > 1_500_000) {
    return [
      { type: "del", text: before },
      { type: "add", text: after }
    ];
  }

  const lcs: Uint16Array[] = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      lcs[i][j] = a[i] === b[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
    }
  }

  const parts: DiffPart[] = [];
  const push = (type: DiffPart["type"], text: string) => {
    const last = parts[parts.length - 1];
    if (last && last.type === type) {
      last.text += text;
    } else {
      parts.push({ type, text });
    }
  };

  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      push("same", a[i]);
      i += 1;
      j += 1;
    } else if (lcs[i + 1][j] >= lcs[i][j + 1]) {
      push("del", a[i]);
      i += 1;
    } else {
      push("add", b[j]);
      j += 1;
    }
  }
  a.slice(i).forEach((token) => push("del", token));
  b.slice(j).forEach((token) => push("add", token));

  return parts;
};
