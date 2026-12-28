import type { SectionId } from "../types/index.js";
import type { TemplateDefinition } from "./library.js";

export const appTemplate: TemplateDefinition = {
  name: "app",
  description: "Defaults for deployable apps and services.",
  sectionOrder: [
    "badges",
    "overview",
    "why",
    "features",
    "development",
    "environment",
    "scripts",
    "contributing",
    "security",
    "license"
  ] satisfies SectionId[]
};
