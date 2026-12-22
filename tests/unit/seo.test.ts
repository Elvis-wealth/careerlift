import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { metadata } from "@/app/layout";

describe("SEO metadata, llms.txt, icon, and OpenGraph image", () => {
  it("configures a dynamic title template and SEO metadata in root layout", () => {
    const title = metadata.title as { default: string; template: string };
    expect(title.template).toBe("%s | CareerLift");
    expect(metadata.openGraph?.siteName).toBe("CareerLift");
    expect(metadata.description).toContain("Nigerian graduates");
  });

  it("includes llms.txt and brand favicon/OG files", () => {
    const llmsPath = path.resolve(process.cwd(), "public/llms.txt");
    expect(existsSync(llmsPath)).toBe(true);
    const llmsText = readFileSync(llmsPath, "utf8");
    expect(llmsText).toContain("# CareerLift");
    expect(llmsText).toContain("/pricing");
    expect(llmsText).toContain("/faq");

    const iconPath = path.resolve(process.cwd(), "src/app/icon.svg");
    expect(existsSync(iconPath)).toBe(true);
    expect(readFileSync(iconPath, "utf8")).toContain(">\n    C\n  </text>");
    expect(existsSync(path.resolve(process.cwd(), "src/app/opengraph-image.tsx"))).toBe(true);
  });
});
