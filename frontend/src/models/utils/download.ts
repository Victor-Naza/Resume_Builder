/** Baixa um arquivo gerado em memoria (ex.: PDF/DOCX vindos da API). */
export const downloadBlob = (blob: Blob, fileName: string) => {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(url);
};

/** Extrai o nome do arquivo do header Content-Disposition. */
export const fileNameFromDisposition = (header: string | undefined, fallback: string): string =>
  header?.match(/filename="?([^"]+)"?/i)?.[1] ?? fallback;
