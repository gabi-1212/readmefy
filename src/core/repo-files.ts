import { readdir } from "node:fs/promises";
import path from "node:path";
import type { MarkdownDocument } from "../types/index.js";
import { readTextIfExists } from "../utils/file.js";
import { normalizePath } from "../utils/paths.js";
import { parseMarkdown } from "./parse-markdown.js";

export class RepoFiles {
  readonly cwd: string;
  private readonly directories = new Map<string, Promise<string[]>>();
  private readonly documents = new Map<
    string,
    Promise<MarkdownDocument | null>
  >();

  constructor(cwd: string) {
    this.cwd = cwd;
  }

  // Compares names from the directory listing so that a wrong case fails on
  // macOS and Windows too, as it does on GitHub.
  async exists(relativePath: string): Promise<boolean> {
    let current = this.cwd;

    for (const segment of normalizePath(path.normalize(relativePath)).split(
      "/"
    )) {
      if (segment === "" || segment === ".") {
        continue;
      }

      if (!(await this.list(current)).includes(segment)) {
        return false;
      }

      current = path.join(current, segment);
    }

    return true;
  }

  async similar(relativePath: string): Promise<string | null> {
    const directory = path.dirname(relativePath);
    const name = path.basename(relativePath).toLowerCase();
    const entries = await this.list(path.join(this.cwd, directory));
    const stem = name.replace(/\.[^.]+$/, "");
    const match =
      entries.find((entry) => entry.toLowerCase() === name) ??
      entries.find(
        (entry) => entry.toLowerCase().replace(/\.[^.]+$/, "") === stem
      );

    return match ? normalizePath(path.join(directory, match)) : null;
  }

  document(relativePath: string): Promise<MarkdownDocument | null> {
    const cached = this.documents.get(relativePath);

    if (cached) {
      return cached;
    }

    const loaded = readTextIfExists(path.join(this.cwd, relativePath)).then(
      (content) =>
        content === null ? null : parseMarkdown(relativePath, content)
    );
    this.documents.set(relativePath, loaded);
    return loaded;
  }

  private list(directory: string): Promise<string[]> {
    const cached = this.directories.get(directory);

    if (cached) {
      return cached;
    }

    const loaded = readdir(directory).catch(() => []);
    this.directories.set(directory, loaded);
    return loaded;
  }
}
