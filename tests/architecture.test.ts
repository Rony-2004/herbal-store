import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { expect, test } from "vitest";

const root = join(import.meta.dirname, "..", "src");
const files = readdirSync(root, { recursive: true, encoding: "utf8" })
  .filter((file) => /\.tsx?$/.test(file))
  .map((file) => join(root, file));

function importsOf(file: string): string[] {
  return [...readFileSync(file, "utf8").matchAll(/(?:from|import)\s*\(?\s*["']([^"']+)["']/g)].map((m) => m[1]!);
}

test("modules are only used through their index file", () => {
  const violations: string[] = [];
  for (const file of files) {
    const path = relative(root, file).split(sep).join("/");
    const isSchema = /^modules\/[^/]+\/schema\.ts$/.test(path);
    for (const target of importsOf(file)) {
      const deepImport = /^@\/modules\/[^/]+\/.+/.test(target);
      // Foreign keys need the other table, so schema files may import schema files.
      const crossModule = path.startsWith("modules/") && /^\.\.\//.test(target);
      const schemaLink = isSchema && /^\.\.\/[^/]+\/schema$/.test(target);
      if (deepImport || (crossModule && !schemaLink)) violations.push(`${path} -> ${target}`);
    }
  }
  expect(violations).toEqual([]);
});

test("shared code and modules do not depend on the layers above them", () => {
  const violations = files.flatMap((file) => {
    const path = relative(root, file).split(sep).join("/");
    const forbidden = path.startsWith("shared/")
      ? /^@\/(modules|app|components)\//
      : path.startsWith("modules/")
        ? /^@\/(app|components)\//
        : null;
    return forbidden ? importsOf(file).filter((t) => forbidden.test(t)).map((t) => `${path} -> ${t}`) : [];
  });
  expect(violations).toEqual([]);
});
