import path from "node:path";
import { parse } from "yaml";
import { readTextIfExists } from "../utils/file.js";
import { closest, uniqueSorted } from "../utils/strings.js";
import type { Rule } from "./types.js";

const COMPOSE_FILES = [
  "compose.yaml",
  "compose.yml",
  "docker-compose.yaml",
  "docker-compose.yml"
];
// Subcommands whose positional arguments are service names. For exec/run
// only the first positional is a service; the rest is the command to run
// inside the container.
const MULTI_SERVICE = new Set([
  "build",
  "kill",
  "logs",
  "pull",
  "restart",
  "rm",
  "start",
  "stop",
  "up"
]);
const SINGLE_SERVICE = new Set(["exec", "run"]);
// Flags that take a separate value, so the value is not a service name.
const VALUE_FLAGS = new Set([
  "--ansi",
  "--build-arg",
  "--entrypoint",
  "--env",
  "--env-file",
  "--index",
  "--parallel",
  "--profile",
  "--progress",
  "--pull",
  "--scale",
  "--signal",
  "--since",
  "--tail",
  "--timeout",
  "--until",
  "--user",
  "--workdir",
  "-e",
  "-p",
  "-t",
  "-u",
  "-w"
]);
const SHELL_LANGUAGES = [
  "",
  "bash",
  "cmd",
  "console",
  "fish",
  "powershell",
  "sh",
  "shell",
  "shell-session",
  "terminal",
  "zsh"
];
const SERVICE_NAME = /^[A-Za-z0-9][A-Za-z0-9_.-]*$/;

export const composeRule: Rule = {
  id: "compose",
  description:
    "Docker Compose commands that name a service the Compose file does not define",
  async check({ analysis, document }) {
    const found = await composeServices(analysis.cwd);
    if (found === null) {
      return [];
    }
    const { file, services } = found;
    const lines = [
      ...document.codeSpans,
      ...document.fences
        .filter((fence) => SHELL_LANGUAGES.includes(fence.language))
        .flatMap((fence) => fence.lines)
    ];

    return lines.flatMap(({ text, line }) =>
      uniqueSorted(
        serviceNamesIn(text).filter((name) => !services.includes(name))
      ).map((name) => {
        const match = closest(name, services);
        return {
          line,
          message: `There is no "${name}" service in ${file}.`,
          ...(match ? { hint: `Did you mean "${match}"?` } : {})
        };
      })
    );
  }
};

async function composeServices(
  cwd: string
): Promise<{ file: string; services: string[] } | null> {
  for (const file of COMPOSE_FILES) {
    const content = await readTextIfExists(path.join(cwd, file));
    if (content === null) {
      continue;
    }
    try {
      const parsed: unknown = parse(content);
      const services =
        parsed !== null && typeof parsed === "object"
          ? (parsed as { services?: unknown }).services
          : null;
      if (services === null || typeof services !== "object") {
        return null;
      }
      const names = Object.keys(services);
      // An empty or unreadable service list proves nothing; stay silent.
      return names.length > 0 ? { file, services: names } : null;
    } catch {
      return null;
    }
  }
  return null;
}

function serviceNamesIn(text: string): string[] {
  const names: string[] = [];
  const pattern =
    /(?:^|[\s;&|(`$])(?:docker[ \t]+compose|docker-compose)[ \t]+([^\n;&|#]*)/g;

  for (const match of text.matchAll(pattern)) {
    const tokens = (match[1] ?? "").trim().split(/\s+/).filter(Boolean);
    // Global compose flags come before the subcommand. -f/--file points
    // at a different Compose file than the one we read, so we cannot be
    // sure which services exist; skip the whole command.
    let index = 0;
    let uncertain = false;
    while (index < tokens.length && tokens[index]?.startsWith("-")) {
      const flag = tokens[index] ?? "";
      if (flag === "-f" || flag === "--file" || flag.startsWith("--file=")) {
        uncertain = true;
        break;
      }
      index += VALUE_FLAGS.has(flag) || flag === "--project-name" ? 2 : 1;
    }
    if (uncertain) {
      continue;
    }

    const subcommand = tokens[index] ?? "";
    if (!MULTI_SERVICE.has(subcommand) && !SINGLE_SERVICE.has(subcommand)) {
      continue;
    }

    const positionals: string[] = [];
    for (let i = index + 1; i < tokens.length; i += 1) {
      const token = tokens[i] ?? "";
      if (token.startsWith("-")) {
        if (VALUE_FLAGS.has(token)) {
          i += 1;
        }
        continue;
      }
      // Placeholders, variables, paths and key=value pairs mean we cannot
      // tell what the author intended; report nothing for this command.
      if (!SERVICE_NAME.test(token)) {
        positionals.length = 0;
        break;
      }
      positionals.push(token);
      if (SINGLE_SERVICE.has(subcommand)) {
        break;
      }
    }
    names.push(...positionals);
  }
  return names;
}
