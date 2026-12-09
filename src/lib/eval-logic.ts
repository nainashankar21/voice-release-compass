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

export type ReviewStatus = "Needs review" | "In review" | "Reviewed";
export type FailureCategory = "Recognition / transcription" | "Endpointing / latency" | "Barge-in / turn-taking" | "Speaker attribution" | "Entity / number accuracy" | "Multilingual / code-switching";
export type ReviewDisposition = "Investigate further" | "Add to simulated curation queue" | "Accepted limitation" | "";
export interface ProbeReview { category: FailureCategory | ""; status: ReviewStatus; owner: string; note: string; disposition: ReviewDisposition; }

export interface EvalCase {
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

// Keep punctuation-insensitive scoring conservative: hyphens, decimal/grouping separators,
// email/domain punctuation, and apostrophes stay inside meaningful identifiers.
const WORD_PATTERN = /[\p{L}\p{N}]+(?:[._%+@/-][\p{L}\p{N}]+)*(?:['’][\p{L}]+)?/gu;

export function tokenizeWords(value: string): string[] {
  return value.normalize("NFKC").toLocaleLowerCase().match(WORD_PATTERN) ?? [];
}

interface TranscriptToken { normalized: string; display: string }
function transcriptTokens(value: string): TranscriptToken[] {
  const matches = [...value.matchAll(WORD_PATTERN)];
  return matches.map((match, index) => {
    const start = match.index ?? 0;
    const nextStart = matches[index + 1]?.index ?? value.length;
    return { normalized: match[0]!.normalize("NFKC").toLocaleLowerCase(), display: value.slice(index === 0 ? 0 : start, nextStart) };
  });
}

export function diffWords(reference: string, hypothesis: string): DiffPart[] {
  const ref = transcriptTokens(reference);
  const hyp = transcriptTokens(hypothesis);
  const rows = ref.length + 1;
  const cols = hyp.length + 1;
  const matrix: number[][] = Array.from({ length: rows }, () => Array<number>(cols).fill(0));
  for (let i = 1; i < rows; i += 1) matrix[i]![0] = i;
  for (let j = 1; j < cols; j += 1) matrix[0]![j] = j;
  for (let i = 1; i < rows; i += 1) for (let j = 1; j < cols; j += 1) {
    matrix[i]![j] = ref[i - 1]!.normalized === hyp[j - 1]!.normalized
      ? matrix[i - 1]![j - 1]!
      : Math.min(matrix[i - 1]![j - 1]! + 1, matrix[i - 1]![j]! + 1, matrix[i]![j - 1]! + 1);
  }
  const reversed: DiffPart[] = [];
  let i = ref.length; let j = hyp.length;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && ref[i - 1]!.normalized === hyp[j - 1]!.normalized && matrix[i]![j] === matrix[i - 1]![j - 1]) {
      reversed.push({ text: hyp[j - 1]!.display, type: "equal" }); i -= 1; j -= 1;
    } else if (i > 0 && j > 0 && matrix[i]![j] === matrix[i - 1]![j - 1]! + 1) {
      reversed.push({ text: `${ref[i - 1]!.display} → ${hyp[j - 1]!.display}`, type: "substitution" }); i -= 1; j -= 1;
    } else if (j > 0 && (i === 0 || matrix[i]![j] === matrix[i]![j - 1]! + 1)) {
      reversed.push({ text: hyp[j - 1]!.display, type: "insertion" }); j -= 1;
    } else { reversed.push({ text: ref[i - 1]!.display, type: "deletion" }); i -= 1; }
  }
  return reversed.reverse();
}


export function calculateWer(reference: string, hypothesis: string): WerResult {
  const ref = tokenizeWords(reference);
  const hyp = tokenizeWords(hypothesis);
  if (ref.length === 0) {
    return { wer: hyp.length === 0 ? 0 : 100, substitutions: 0, deletions: 0, insertions: hyp.length, referenceWords: 0 };
  }
  const rows = ref.length + 1;
  const cols = hyp.length + 1;
  const costs: number[][] = Array.from({ length: rows }, () => Array<number>(cols).fill(0));
  for (let i = 1; i < rows; i += 1) costs[i]![0] = i;
  for (let j = 1; j < cols; j += 1) costs[0]![j] = j;
  for (let i = 1; i < rows; i += 1) for (let j = 1; j < cols; j += 1) {
    costs[i]![j] = Math.min(
      costs[i - 1]![j - 1]! + (ref[i - 1] === hyp[j - 1] ? 0 : 1),
      costs[i - 1]![j]! + 1,
      costs[i]![j - 1]! + 1,
    );
  }
  let substitutions = 0; let deletions = 0; let insertions = 0;
  let i = ref.length; let j = hyp.length;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && ref[i - 1] === hyp[j - 1] && costs[i]![j] === costs[i - 1]![j - 1]) { i -= 1; j -= 1; }
    else if (i > 0 && j > 0 && costs[i]![j] === costs[i - 1]![j - 1]! + 1) { substitutions += 1; i -= 1; j -= 1; }
    else if (i > 0 && (j === 0 || costs[i]![j] === costs[i - 1]![j]! + 1)) { deletions += 1; i -= 1; }
    else { insertions += 1; j -= 1; }
  }
  return {
    wer: Math.round(((substitutions + deletions + insertions) / ref.length) * 1000) / 10,
    substitutions, deletions, insertions, referenceWords: ref.length,
  };
}

export function evaluateReleaseGate(
  slices: SliceSummary[], candidateP95: number, maxP95: number, maxRegression: number,
): GateRuleResult[] {
  if (slices.length === 0) {
    throw new Error("At least one slice is required to evaluate the release gate.");
  }

  const regressions = slices.map((slice) => ({ slice, regression: slice.candidateWer - slice.baselineWer }))
    .filter(({ regression }) => regression > maxRegression);
  const worst = slices.reduce((current, slice) => {
    const regression = slice.candidateWer - slice.baselineWer;
    return regression > current.regression ? { slice, regression } : current;
  }, { slice: slices[0]!, regression: slices[0]!.candidateWer - slices[0]!.baselineWer });
  return [
    {
      id: "latency", label: "Candidate p95 TTFA", passed: candidateP95 <= maxP95,
      actual: candidateP95, limit: maxP95,
      detail: candidateP95 <= maxP95
        ? `${candidateP95} ms is within the ${maxP95} ms limit`
        : `Candidate p95 TTFA is ${candidateP95} ms — ${candidateP95 - maxP95} ms over the ${maxP95} ms limit`,
    },
    {
      id: "regression", label: "Maximum slice WER regression", passed: regressions.length === 0,
      actual: Math.round(worst.regression * 10) / 10, limit: maxRegression,
      detail: regressions.length === 0
        ? `Worst slice is ${worst.slice.shortName} at +${worst.regression.toFixed(1)}%, within +${maxRegression.toFixed(1)}%`
        : regressions.map(({ slice, regression }) => `${slice.name}: +${regression.toFixed(1)}% exceeds +${maxRegression.toFixed(1)}% by ${(regression - maxRegression).toFixed(1)}%`).join("; "),
    },
  ];
}

export function formatDuration(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = Math.floor(totalSeconds % 60);
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}
