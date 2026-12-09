import type { AiImportResultDto, ResumeDto } from "@curriculo/shared";
import { useState } from "react";
import { useImportAnalysis } from "../../models/use-import-analysis";
import { ImportReview } from "../import/ImportReview";
import { ImportSource } from "../import/ImportSource";
import { PanelShell } from "./PanelShell";

interface ImportPanelProps {
  resume: ResumeDto;
  /** Recebe o curriculo com as partes aceitas (vira um passo de desfazer). */
  onApply: (next: ResumeDto, appliedParts: number) => void;
}

export const ImportPanel = ({ resume, onApply }: ImportPanelProps) => {
  const analysis = useImportAnalysis(resume.id);
  const [result, setResult] = useState<AiImportResultDto | null>(null);

  return (
    <PanelShell
      title="Importar"
      description="Traga conteúdo de um currículo antigo, de um print ou do seu LinkedIn. Você revisa cada parte antes de aplicar."
    >
      {result ? (
        <ImportReview
          current={resume}
          incoming={result}
          onCancel={() => setResult(null)}
          onApply={(next, parts) => {
            setResult(null);
            onApply(next, parts);
          }}
        />
      ) : (
        <>
          <ImportSource pending={analysis.isPending} onSubmit={(input) => analysis.mutate(input, { onSuccess: setResult })} />
          {analysis.error ? (
            <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {analysis.error instanceof Error ? analysis.error.message : "Não foi possível analisar."}
            </p>
          ) : null}
        </>
      )}
    </PanelShell>
  );
};
