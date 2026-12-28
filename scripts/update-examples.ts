import { readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runGenerateCommand } from "../src/commands/generate.js";

const examples = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../examples"
);

for (const example of await readdir(examples)) {
  const { outputPath } = await runGenerateCommand({
    cwd: path.join(examples, example),
    force: true
  });
  console.log(`Updated ${path.relative(process.cwd(), outputPath)}`);
}
