import { describe, expect, it } from "vitest";

import { calculateSampleWeightedWer, calculateWer, diffWords, evaluateReleaseGate } from "@/lib/eval-logic";
import { evalCases, sliceSummaries } from "@/data/eval-data";

describe("sample-weighted slice WER", () => {
  it("weights each slice WER by its represented sample count", () => {
    const slices = [
      { id: "conversation" as const, name: "A", shortName: "A", samples: 1, baselineWer: 8, candidateWer: 10, baselineLatency: 500, candidateLatency: 510 },
      { id: "noise" as const, name: "B", shortName: "B", samples: 3, baselineWer: 4, candidateWer: 5, baselineLatency: 520, candidateLatency: 530 },
    ];

    expect(calculateSampleWeightedWer(slices, "baselineWer")).toBe(5);
    expect(calculateSampleWeightedWer(slices, "candidateWer")).toBe(6.25);
  });

  it("rejects empty slices and invalid sample counts", () => {
    expect(() => calculateSampleWeightedWer([], "candidateWer")).toThrow("At least one slice");
    expect(() => calculateSampleWeightedWer([
      { id: "noise", name: "Noise", shortName: "Noise", samples: 0, baselineWer: 1, candidateWer: 1, baselineLatency: 500, candidateLatency: 500 },
    ], "candidateWer")).toThrow("positive, finite sample count");
  });
});

describe("release gate rules", () => {
  it("rejects an empty slice collection", () => {
    expect(() => evaluateReleaseGate([], 610, 650, 1.5)).toThrow("At least one slice is required");
  });

  it("passes at the requested 650 ms and 1.5% defaults", () => {
    const rules = evaluateReleaseGate(sliceSummaries, 610, 650, 1.5);
    expect(rules.every((rule) => rule.passed)).toBe(true);
  });

  it("passes when candidate p95 TTFA exactly meets the configured limit", () => {
    const latency = evaluateReleaseGate(sliceSummaries, 610, 610, 1.5).find((rule) => rule.id === "latency");
    expect(latency?.passed).toBe(true);
    expect(latency?.actual).toBe(610);
    expect(latency?.limit).toBe(610);
  });

  it("blocks when 610 ms p95 exceeds a 600 ms limit", () => {
    const latency = evaluateReleaseGate(sliceSummaries, 610, 600, 1.5).find((rule) => rule.id === "latency");
    expect(latency?.passed).toBe(false);
    expect(latency?.detail).toContain("10 ms over");
  });

  it("blocks the noisy slice when its +0.8% regression exceeds a 0.5% limit", () => {
    const rules = evaluateReleaseGate(sliceSummaries, 610, 650, 0.5);
    const regression = rules.find((rule) => rule.id === "regression");
    expect(regression?.passed).toBe(false);
    expect(regression?.detail).toContain("Noisy Acoustic Environments");
    expect(regression?.detail).toContain("+0.8%");
  });
});

describe("probe fixture metric integrity", () => {
  it("derives every displayed baseline and candidate WER from its visible transcript", () => {
    for (const item of evalCases) {
      expect(item.baselineWer).toBe(calculateWer(item.groundTruth, item.baseline).wer);
      expect(item.candidateWer).toBe(calculateWer(item.groundTruth, item.candidate).wer);
    }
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

  it("aligns normalized words while preserving the original candidate casing and punctuation", () => {
    const parts = diffWords("Wait—actually, switch to Tuesday.", "wait actually switch to tuesday");
    expect(parts.every((part) => part.type === "equal")).toBe(true);
    expect(parts.map((part) => part.text).join("")).toBe("wait actually switch to tuesday");
  });

  it("keeps meaningful numeric and identifier distinctions", () => {
    expect(calculateWer("The reading is 38.6", "The reading is 38").wer).toBeGreaterThan(0);
    expect(calculateWer("order ORD-8849-X", "order ORD 8849 X").wer).toBeGreaterThan(0);
    expect(calculateWer("email a@northstar.io", "email a at northstar dot io").wer).toBeGreaterThan(0);
  });

  it("marks a changed word as an amber substitution in the diff", () => {
    expect(diffWords("Pier 17", "Pier 70")).toContainEqual({ text: "17 → 70", type: "substitution" });
  });
});
