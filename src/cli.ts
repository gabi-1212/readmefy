import path from "node:path";
import process from "node:process";
import { Command, Option } from "commander";
import packageJson from "../package.json" with { type: "json" };
import { runCheckCommand } from "./commands/check.js";
import { runDoctorCommand } from "./commands/doctor.js";
import { runGenerateCommand } from "./commands/generate.js";
import { runInitCommand } from "./commands/init.js";
import {
  TEMPLATE_NAMES,
  type CheckCommandOptions,
  type CommandResult,
  type GenerateCommandOptions,
  type TemplateName
} from "./types/index.js";
import { createLogger } from "./utils/logger.js";
import { normalizePath } from "./utils/paths.js";
import { formatAnnotations, formatReport } from "./utils/report.js";

const program = new Command();

program
  .name("readmefy")
  .description("Check that your README still matches your code.")
  .version(packageJson.version);

command("generate", { isDefault: true })
  .description("Update the readmefy blocks in a README, or create a README")
  .option("--output <file>", "README to write", undefined)
  .option("--force", "Replace the whole README, including your own text", false)
  .option("--check", "Same as the check command", false)
  .option("--no-preserve", "Update protected blocks too")
  .action(async (options) => {
    if (options.check) {
      await check(normalizeOptions(options));
      return;
    }

    const result = await runGenerateCommand(normalizeOptions(options));

    if (options.json) {
      console.log(JSON.stringify(result, null, 2));
      return;
    }

    console.log(describeResult(result));

    if (result.status === "unmanaged") {
      const { blocks } = await runDoctorCommand(normalizeOptions(options));
      console.log(howToAddBlocks(blocks));
    }
  });

command("check")
  .description("Report what the README gets wrong about the repository")
  .argument("[files...]", "Markdown files to check (default: README.md)")
  .option("--output <file>", "README to check")
  .option("--no-preserve", "Check protected blocks too")
  .action(async (files: string[], options) => {
    await check({ ...normalizeOptions(options), files });
  });

command("init")
  .description("Create a readmefy.config.json")
  .option("--force", "Overwrite an existing config", false)
  .action(async (options) => {
    const result = await runInitCommand(normalizeOptions(options));
    if (options.json) {
      console.log(JSON.stringify(result, null, 2));
      return;
    }

    console.log(
      result.created
        ? `Created ${result.outputPath} using the ${result.template} template.`
        : `Config already exists: ${result.outputPath}`
    );
  });

command("doctor")
  .description("Show what readmefy detects in the repository")
  .action(async (options) => {
    const logger = createLogger(Boolean(options.debug));
    const result = await runDoctorCommand(normalizeOptions(options));
    logger.debug(`Analysed ${result.cwd}`);

    if (options.json) {
      console.log(JSON.stringify(result, null, 2));
      return;
    }

    console.log(`Project: ${result.title}`);
    console.log(`Primary type: ${result.projectType}`);
    console.log(`Template: ${result.template}`);
    console.log(`Package manager: ${result.packageManager}`);
    console.log(
      `Frameworks: ${result.frameworks.join(", ") || "None detected"}`
    );
    console.log(`Available blocks: ${result.blocks.join(", ") || "None"}`);
    console.log(`Detected files: ${result.detectedFiles.join(", ") || "None"}`);

    if (result.warnings.length > 0) {
      console.log("Warnings:");
      for (const warning of result.warnings) {
        console.log(`- ${warning}`);
      }
    }
  });

program.parseAsync(process.argv).catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});

function command(name: string, options?: { isDefault: boolean }): Command {
  return program
    .command(name, options)
    .option("--json", "Print JSON output", false)
    .addOption(
      new Option("--template <name>", "Section layout to use").choices([
        ...TEMPLATE_NAMES
      ])
    )
    .option("--no-badges", "Leave out badges")
    .option("--cwd <path>", "Run from a different working directory")
    .option("--debug", "Enable debug logging", false);
}

async function check(options: CheckCommandOptions): Promise<void> {
  const result = await runCheckCommand(options);

  if (!result.ok) {
    process.exitCode = 1;
  }

  if (options.json) {
    console.log(JSON.stringify(result, null, 2));
    return;
  }

  const color = Boolean(process.stdout.isTTY) && !process.env.NO_COLOR;
  console.log(formatReport(result, color));

  if (process.env.GITHUB_ACTIONS === "true" && !result.ok) {
    const root = process.env.GITHUB_WORKSPACE ?? process.cwd();
    const directory = path.relative(root, path.resolve(options.cwd ?? "."));
    console.log(formatAnnotations(result.findings, normalizePath(directory)));
  }
}

function describeResult(result: CommandResult): string {
  switch (result.status) {
    case "created":
      return `Created ${result.outputPath}`;
    case "updated":
      return `Updated ${result.updatedSections.join(", ")} in ${result.outputPath}`;
    case "unchanged":
      return `Already up to date: ${result.outputPath}`;
    case "unmanaged":
      return `Left ${result.outputPath} alone, because it has no readmefy blocks.`;
  }
}

function howToAddBlocks(blocks: string[]): string {
  const id = blocks.find((block) => block === "scripts") ?? blocks[0];

  if (!id) {
    return "";
  }

  return [
    "",
    "To keep a part of it up to date, add an empty block where you want it and run readmefy again:",
    "",
    `  <!-- readmefy:start:${id} -->`,
    `  <!-- readmefy:end:${id} -->`,
    "",
    `Blocks available here: ${blocks.join(", ")}`,
    "To find mistakes in the README, run: readmefy check"
  ].join("\n");
}

function normalizeOptions(
  input: Record<string, unknown>
): GenerateCommandOptions {
  return {
    ...(typeof input.output === "string" ? { output: input.output } : {}),
    ...(typeof input.force === "boolean" ? { force: input.force } : {}),
    ...(typeof input.json === "boolean" ? { json: input.json } : {}),
    ...(typeof input.template === "string"
      ? { template: input.template as TemplateName }
      : {}),
    ...(typeof input.badges === "boolean" ? { badges: input.badges } : {}),
    ...(input.preserve === false ? { preserve: false } : {}),
    ...(typeof input.cwd === "string" ? { cwd: input.cwd } : {}),
    ...(typeof input.debug === "boolean" ? { debug: input.debug } : {})
  };
}
