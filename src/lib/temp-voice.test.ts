import { describe, expect, it } from "vitest";
import { bitrateOptions, parseLimit, previewName } from "./temp-voice";

describe("previewName", () => {
  it("fills all placeholders", () => {
    expect(previewName("Talk {number}  {user.name} ({user.tag})", "Jan", "notjan", 2)).toBe("Talk 2 Jan (notjan)");
  });

  it("falls back and respects the Discord limit", () => {
    expect(previewName("  ", "Jan", "notjan")).toBe("Sprachkanal");
    expect(previewName("x".repeat(150), "Jan", "notjan")).toHaveLength(100);
  });
});

describe("parseLimit", () => {
  it("accepts digits only and treats empty as unlimited", () => {
    expect(parseLimit("")).toBe(0);
    expect(parseLimit("1a2")).toBe(12);
    expect(parseLimit("123")).toBe(12);
  });
});

describe("bitrateOptions", () => {
  it("respects the boost level but keeps the saved value", () => {
    expect(bitrateOptions(96, null)).toEqual([64, 96]);
    expect(bitrateOptions(96, 80)).toEqual([64, 80, 96]);
  });
});
