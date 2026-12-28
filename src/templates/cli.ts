import type { SectionId } from "../types/index.js";
import type { TemplateDefinition } from "./library.js";

export const cliTemplate: TemplateDefinition = {
  name: "cli",
  description: "Defaults for installable command-line tools.",
  sectionOrder: [
    "badges",
    "overview",
    "why",
    "features",
    "installation",
    "usage",
    "environment",
    "development",
    "scripts",
    "contributing",
    "security",
    "license"
  ] satisfies SectionId[]
};
