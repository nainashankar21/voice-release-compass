import { describe, expect, it } from "vitest";

import { calculateWer, diffWords, evaluateReleaseGate } from "@/lib/eval-logic";
import { sliceSummaries } from "@/data/eval-data";

describe("release gate rules", () => {
  it("passes at the requested 650 ms and 1.5% defaults", () => {
    const rules = evaluateReleaseGate(sliceSummaries, 610, 650, 1.5);
    expect(rules.every((rule) => rule.passed)).toBe(true);
  });

  it("blocks when 610 ms p95 exceeds a 600 ms limit", () => {
    const rules = evaluateReleaseGate(sliceSummaries, 610, 600, 1.5);
    expect(rules.find((rule) => rule.id === "latency")?.passed).toBe(false);
    expect(rules.find((rule) => rule.id === "latency")?.detail).toContain("10 ms over");
  });

  it("blocks the noisy slice when its +0.8% regression exceeds a 0.5% limit", () => {
    const rules = evaluateReleaseGate(sliceSummaries, 610, 650, 0.5);
    const regression = rules.find((rule) => rule.id === "regression");
    expect(regression?.passed).toBe(false);
    expect(regression?.detail).toContain("Noisy Acoustic Environments");
    expect(regression?.detail).toContain("+0.8%");
  });
});

describe("word error rate", () => {
  it("counts one substitution in four words as 25% WER", () => {
    expect(calculateWer("the blue folder now", "the blue file now")).toMatchObject({
      wer: 25,
      substitutions: 1,
      deletions: 0,
      insertions: 0,
      referenceWords: 4,
    });
  });

  it("ignores punctuation and case when comparing words", () => {
    expect(calculateWer("Wait—actually, switch to Tuesday.", "wait actually switch to tuesday").wer).toBe(0);
  });

  it("marks a changed word as an amber substitution in the diff", () => {
    expect(diffWords("Pier 17", "Pier 70")).toContainEqual({ text: "17 → 70", type: "substitution" });
  });
});
