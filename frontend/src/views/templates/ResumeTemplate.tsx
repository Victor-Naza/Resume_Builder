import type { ResumeDto } from "@curriculo/shared";
import { CreativeTemplate } from "./CreativeTemplate";
import { ExecutiveTemplate } from "./ExecutiveTemplate";
import { MinimalTemplate } from "./MinimalTemplate";
import { ModernTemplate } from "./ModernTemplate";
import { ProfessionalTemplate } from "./ProfessionalTemplate";

/** Renderiza o template escolhido no curriculo. Unica fonte do visual (preview, miniaturas e PDF). */
export const ResumeTemplate = ({ resume }: { resume: ResumeDto }) => {
  switch (resume.templateId) {
    case "minimal":
      return <MinimalTemplate resume={resume} />;
    case "modern":
      return <ModernTemplate resume={resume} />;
    case "professional":
      return <ProfessionalTemplate resume={resume} />;
    case "executive":
      return <ExecutiveTemplate resume={resume} />;
    default:
      return <CreativeTemplate resume={resume} />;
  }
};
