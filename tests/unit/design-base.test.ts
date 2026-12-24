import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buttonClasses } from "@/components/button";

const TOKEN_FILE = path.resolve(process.cwd(), "src/app/globals.css");
const SRC_DIR = path.resolve(process.cwd(), "src");

function listSourceFiles(dir: string): string[] {
  const entries = readdirSync(dir);
  const files: string[] = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry);
    const info = statSync(fullPath);
    if (info.isDirectory()) {
      files.push(...listSourceFiles(fullPath));
    } else if (/\.(ts|tsx|css)$/.test(entry)) {
      files.push(fullPath);
    }
  }
  return files;
}

describe("design tokens and shared components", () => {
  it("defines all core black-and-white tokens in globals.css", () => {
    const css = readFileSync(TOKEN_FILE, "utf8");
    expect(css).toContain("--color-background: #ffffff;");
    expect(css).toContain("--color-foreground: #000000;");
    expect(css).toContain("--color-primary: #000000;");
    expect(css).toContain("--color-primary-foreground: #ffffff;");
    expect(css).toContain("--color-border: #000000;");
    expect(css).toContain("min-height: 100svh;");
    expect(css).toContain("min-height: 100vh;");
  });

  it("contains no hardcoded colours outside globals.css", () => {
    const colorPattern = /#[0-9a-fA-F]{3,8}\b|\b(?:rgb|rgba|hsl|hsla|oklch)\(/;
    const files = listSourceFiles(SRC_DIR).filter((file) => file !== TOKEN_FILE);
    for (const file of files) {
      const content = readFileSync(file, "utf8");
      expect(content, `Hardcoded colour found in ${file}`).not.toMatch(colorPattern);
    }
  });

  it("builds primary and secondary button classes from design tokens", () => {
    const primary = buttonClasses("primary");
    expect(primary).toContain("bg-primary");
    expect(primary).toContain("text-primary-foreground");
    expect(primary).toContain("enabled:hover:bg-background");
    expect(primary).toContain("enabled:hover:text-foreground");
    expect(primary).toContain("enabled:active:scale-[0.98]");
    expect(primary).toContain("focus-ring");

    const secondary = buttonClasses("secondary");
    expect(secondary).toContain("bg-background");
    expect(secondary).toContain("text-foreground");
    expect(secondary).toContain("enabled:hover:bg-primary");
    expect(secondary).toContain("enabled:hover:text-primary-foreground");
    expect(secondary).toContain("enabled:active:scale-[0.98]");
    expect(secondary).toContain("border-border");
  });
});
