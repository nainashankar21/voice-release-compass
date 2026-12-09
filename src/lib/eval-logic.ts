export type SliceId = "conversation" | "multilingual" | "entities" | "noise";

export interface SliceSummary {
  id: SliceId;
  name: string;
  shortName: string;
  samples: number;
  baselineWer: number;
  candidateWer: number;
  baselineLatency: number;
  candidateLatency: number;
}

export type ReviewStatus = "Needs review" | "In review" | "Reviewed";\nexport type FailureCategory = "Recognition / transcription" | "Endpointing / latency" | "Barge-in / turn-taking" | "Speaker attribution" | "Entity / number accuracy" | "Multilingual / code-switching";\nexport type ReviewDisposition = "Investigate further" | "Add to simulated curation queue" | "Accepted limitation" | "";\nexport interface ProbeReview { category: FailureCategory | ""; status: ReviewStatus; owner: string; note: string; disposition: ReviewDisposition; }\n\nexport interface EvalCase {
  id: string;
  title: string;
  slice: SliceId;
  language: string;
  duration: number;
  groundTruth: string;
  baseline: string;
  candidate: string;
  baselineWer: number;
  candidateWer: number;
  baselineVad: number;
  candidateVad: number;
  baselineInference: number;
  candidateInference: number;
}

export interface WerResult {
  wer: number;
  substitutions: number;
  deletions: number;
  insertions: number;
  referenceWords: number;
}

export type DiffPartType = "equal" | "deletion" | "insertion" | "substitution";
export interface DiffPart {
  text: string;
  type: DiffPartType;
}

export interface GateRuleResult {
  id: "latency" | "regression";
  label: string;
  passed: boolean;
  actual: number;
  limit: number;
  detail: string;
}

export function calculateSampleWeightedWer(
  slices: SliceSummary[],
  metric: "baselineWer" | "candidateWer",
): number {
  if (slices.length === 0) {
    throw new Error("At least one slice is required to calculate weighted WER.");
  }

  let totalSamples = 0;
  let weightedWer = 0;
  for (const slice of slices) {
    if (!Number.isFinite(slice.samples) || slice.samples <= 0) {
      throw new Error("Every slice must have a positive, finite sample count.");
    }
    if (!Number.isFinite(slice[metric]) || slice[metric] < 0) {
      throw new Error("Every slice WER must be a finite, non-negative number.");
    }
    totalSamples += slice.samples;
    weightedWer += slice[metric] * slice.samples;
  }

  return weightedWer / totalSamples;
}

// Keep punctuation-insensitive scoring conservative: hyphens, decimal/grouping separators,\n// email/domain punctuation, and apostrophes stay inside meaningful identifiers.\nconst WORD_PATTERN = /[\\p{L}\\p{N}]+(?:[._%+@/-][\\p{L}\\p{N}]+)*(?:['’][\\p{L}]+)?/gu;\n\nexport function tokenizeWords(value: string): string[] {\n  return value.normalize("NFKC").toLocaleLowerCase().match(WORD_PATTERN) ?? [];\n}\n\ninterface TranscriptToken { normalized: string; display: string }\nfunction transcriptTokens(value: string): TranscriptToken[] {\n  const matches = [...value.matchAll(WORD_PATTERN)];\n  return matches.map((match, index) => {\n    const start = match.index ?? 0;\n    const nextStart = matches[index + 1]?.index ?? value.length;\n    return { normalized: match[0]!.normalize("NFKC").toLocaleLowerCase(), display: value.slice(index === 0 ? 0 : start, nextStart) };\n  });\n}\n\nexport function diffWords(reference: string, hypothesis: string): DiffPart[] {\n  const ref = transcriptTokens(reference);\n  const hyp = transcriptTokens(hypothesis);\n  const rows = ref.length + 1;\n  const cols = hyp.length + 1;\n  const matrix: number[][] = Array.from({ length: rows }, () => Array<number>(cols).fill(0));\n  for (let i = 1; i < rows; i += 1) matrix[i]![0] = i;\n  for (let j = 1; j < cols; j += 1) matrix[0]![j] = j;\n  for (let i = 1; i < rows; i += 1) for (let j = 1; j < cols; j += 1) {\n    matrix[i]![j] = ref[i - 1]!.normalized === hyp[j - 1]!.normalized\n      ? matrix[i - 1]![j - 1]!\n      : Math.min(matrix[i - 1]![j - 1]! + 1, matrix[i - 1]![j]! + 1, matrix[i]![j - 1]! + 1);\n  }\n  const reversed: DiffPart[] = [];\n  let i = ref.length; let j = hyp.length;\n  while (i > 0 || j > 0) {\n    if (i > 0 && j > 0 && ref[i - 1]!.normalized === hyp[j - 1]!.normalized && matrix[i]![j] === matrix[i - 1]![j - 1]) {\n      reversed.push({ text: hyp[j - 1]!.display, type: "equal" }); i -= 1; j -= 1;\n    } else if (i > 0 && j > 0 && matrix[i]![j] === matrix[i - 1]![j - 1]! + 1) {\n      reversed.push({ text: `${ref[i - 1]!.display} → ${hyp[j - 1]!.display}`, type: "substitution" }); i -= 1; j -= 1;\n    } else if (j > 0 && (i === 0 || matrix[i]![j] === matrix[i]![j - 1]! + 1)) {\n      reversed.push({ text: hyp[j - 1]!.display, type: "insertion" }); j -= 1;\n    } else { reversed.push({ text: ref[i - 1]!.display, type: "deletion" }); i -= 1; }\n  }\n  return reversed.reverse();\n}\n
