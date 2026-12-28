import type { SectionId, TemplateName } from "../types/index.js";

export interface TemplateDefinition {
  name: TemplateName;
  description: string;
  sectionOrder: SectionId[];
}

export const libraryTemplate: TemplateDefinition = {
  name: "library",
  description: "Readable defaults for reusable packages and SDKs.",
  sectionOrder: [
    "badges",
    "overview",
    "why",
    "features",
    "installation",
    "usage",
    "development",
    "scripts",
    "contributing",
    "security",
    "license"
  ]
};
