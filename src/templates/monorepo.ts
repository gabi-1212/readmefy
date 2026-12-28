import type { SectionId } from "../types/index.js";
import type { TemplateDefinition } from "./library.js";

export const monorepoTemplate: TemplateDefinition = {
  name: "monorepo",
  description: "Defaults for multi-package workspaces and templates.",
  sectionOrder: [
    "badges",
    "overview",
    "why",
    "features",
    "packages",
    "development",
    "environment",
    "scripts",
    "contributing",
    "security",
    "license"
  ] satisfies SectionId[]
};
