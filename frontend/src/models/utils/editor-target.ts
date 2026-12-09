/** O que esta aberto no painel de edicao. */
export type EditorTarget =
  | { kind: "header" }
  | { kind: "section"; id: string }
  | { kind: "template" }
  | { kind: "appearance" }
  | { kind: "ats" }
  | { kind: "match" }
  | { kind: "import" }
  | { kind: "versions" };

export const isSameTarget = (a: EditorTarget, b: EditorTarget): boolean => {
  if (a.kind === "section" && b.kind === "section") {
    return a.id === b.id;
  }

  return a.kind === b.kind;
};
