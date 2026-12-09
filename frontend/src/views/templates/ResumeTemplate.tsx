import type { ResumeDto } from "@curriculo/shared";
import { ClassicTemplate } from "./ClassicTemplate";
import { CompactTemplate } from "./CompactTemplate";
import { ContemporaryTemplate } from "./ContemporaryTemplate";
import { CreativeTemplate } from "./CreativeTemplate";
import { ElegantTemplate } from "./ElegantTemplate";
import { ExecutiveTemplate } from "./ExecutiveTemplate";
import { MinimalTemplate } from "./MinimalTemplate";
import { ModernTemplate } from "./ModernTemplate";
import { ProfessionalTemplate } from "./ProfessionalTemplate";
import { SidebarTemplate } from "./SidebarTemplate";
import { TimelineTemplate } from "./TimelineTemplate";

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
    case "classic":
      return <ClassicTemplate resume={resume} />;
    case "elegant":
      return <ElegantTemplate resume={resume} />;
    case "compact":
      return <CompactTemplate resume={resume} />;
    case "timeline":
      return <TimelineTemplate resume={resume} />;
    case "contemporary":
      return <ContemporaryTemplate resume={resume} />;
    case "sidebar":
      return <SidebarTemplate resume={resume} />;
    default:
      return <CreativeTemplate resume={resume} />;
  }
};
