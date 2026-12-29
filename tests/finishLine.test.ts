import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const read = (file: string) => readFileSync(resolve(import.meta.dirname, "..", file), "utf8");

describe("the finish line", () => {
  it("belongs to the road kit, so that it is not painted twice", () => {
    expect(read("src/render/underpass.ts")).toContain("kit.line");
    const main = read("src/main.ts");
    expect(main).not.toContain("createFinishLineGroup");
    expect(main).not.toContain("startStripe");
  });
});
