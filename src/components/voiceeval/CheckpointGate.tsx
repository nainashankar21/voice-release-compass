import { useMemo } from "react";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Clock3,
  MessagesSquare,
  ShieldCheck,
  ShieldX,
  UsersRound,
  X,
} from "lucide-react";

import { CANDIDATE, CANDIDATE_P95, BASELINE, sliceSummaries } from "@/data/eval-data";
import { calculateSampleWeightedWer, evaluateReleaseGate } from "@/lib/eval-logic";

interface CheckpointGateProps {
  maxLatency: number;
  maxRegression: number;
  onMaxLatencyChange: (value: number) => void;
  onMaxRegressionChange: (value: number) => void;
}

const weightedBaselineWer = calculateSampleWeightedWer(sliceSummaries, "baselineWer");
const weightedCandidateWer = calculateSampleWeightedWer(sliceSummaries, "candidateWer");
const weightedWerDelta = Math.round((weightedCandidateWer - weightedBaselineWer) * 10) / 10;

const kpis = [
  {
    label: "Sample-weighted slice WER",
    candidate: `${weightedCandidateWer.toFixed(1)}%`,
    baseline: `${weightedBaselineWer.toFixed(1)}%`,
    delta: `${weightedWerDelta > 0 ? "+" : weightedWerDelta < 0 ? "−" : ""}${Math.abs(weightedWerDelta).toFixed(1)} pp`,
    note: weightedWerDelta <= 0 ? "improved" : "regressed",
    direction: weightedWerDelta > 0 ? "up" : "down",
    icon: Activity,
  },
  {
    label: "Turn-Taking & Barge-In Recovery",
    candidate: "91.4%",
    baseline: "85.8%",
    delta: "+5.6%",
    note: "improved",
    direction: "up",
    icon: MessagesSquare,
  },
  {
    label: "Diarization Error Rate",
    candidate: "4.8%",
    baseline: "5.1%",
    delta: "−0.3%",
    note: "improved",
    direction: "down",
    icon: UsersRound,
  },
  {
    label: "p95 Time-to-First-Audio",
    candidate: "610 ms",
    baseline: "540 ms",
    delta: "+70 ms",
    note: "slower",
    direction: "up",
    icon: Clock3,
  },
];

export function CheckpointGate({ maxLatency, maxRegression, onMaxLatencyChange, onMaxRegressionChange }: CheckpointGateProps) {
  const rules = useMemo(
    () => evaluateReleaseGate(sliceSummaries, CANDIDATE_P95, maxLatency, maxRegression),
    [maxLatency, maxRegression],
  );
  const failedRules = rules.filter((rule) => !rule.passed);
  const passed = failedRules.length === 0;
  const latencyHeadroom = maxLatency - CANDIDATE_P95;
  const latencyWithinBudget = latencyHeadroom >= 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <div className="mb-1.5 flex items-center gap-2 font-mono text-[10px] font-medium tracking-[0.14em] text-info">
            <span className="size-1.5 rounded-full bg-info" aria-hidden="true" />
            CHECKPOINT RELEASE REVIEW
          </div>
          <h2 className="text-2xl font-semibold tracking-[-0.025em] sm:text-[28px]">Ship with evidence, not instinct.</h2>
          <p className="mt-1.5 max-w-2xl text-[13px] leading-5 text-muted-foreground">
            Compare illustrative fixture metrics for {CANDIDATE} and {BASELINE} across four adversarial slices. Sample counts are represented fixture totals, not records from a live evaluation run.
          </p>
          <p className="mt-1 max-w-2xl text-[10px] leading-4 text-muted-foreground">WER is word error rate. p95 TTFA is the 95th-percentile time to first audio; lower is faster. The WER summary is a sample-count-weighted calculation from the slice fixtures below; it is an estimate, not a corpus-level WER. The other KPI values remain illustrative fixtures.</p>
        </div>
        <div className="shrink-0 font-mono text-[10px] leading-4 text-muted-foreground sm:text-right">
          <p>ILLUSTRATIVE RUN · EV-DEMO-084</p>
          <p>DATASET V1 · POLICY 04 · FIXTURE</p>
        </div>
      </div>

      <section
        aria-live="polite"
        className={`overflow-hidden rounded-xl border card-shadow ${passed ? "border-success/25 bg-success-soft" : "border-destructive/25 bg-diff-delete"}`}
      >
        <div className="grid lg:grid-cols-[1.15fr_1fr]">
          <div className="p-5 sm:p-6">
            <div className="flex items-start gap-3.5">
              <div className={`mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-lg border bg-card ${passed ? "text-success" : "text-destructive"}`}>
                {passed ? <ShieldCheck className="size-5" strokeWidth={1.8} /> : <ShieldX className="size-5" strokeWidth={1.8} />}
              </div>
              <div className="min-w-0">
                <p className={`font-mono text-[10px] font-semibold tracking-[0.13em] ${passed ? "text-success" : "text-destructive"}`}>
                  RELEASE GATE · {rules.length - failedRules.length}/{rules.length} RULES SATISFIED
                </p>
                <h3 className="mt-1 text-xl font-semibold tracking-[-0.02em] sm:text-[22px]">
                  {passed ? "PASS — Demo Release Policy Satisfied" : "BLOCKED — Demo Release Policy Failed"}
                </h3>
                <p className="mt-1.5 text-[12px] leading-5 text-muted-foreground">
                  {passed
                    ? `All ${rules.length} illustrative policy rules pass for this fixture dataset. Candidate p95 TTFA is ${CANDIDATE_P95} ms, ${latencyHeadroom} ms inside the ${maxLatency} ms budget; the worst slice WER regression is within the configured limit. This is not a live model-promotion decision.`
                    : `The demo policy fails ${failedRules.length} of ${rules.length} rules for this fixture dataset. ${failedRules.map((rule) => rule.detail).join(". ")}. This is not a live model-promotion decision.`}
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-2">
              {rules.map((rule) => (
                <div key={rule.id} className="flex items-start gap-2.5 rounded-lg border bg-card/80 px-3 py-2.5">
                  <span className={`mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full ${rule.passed ? "bg-success text-success-foreground" : "bg-destructive text-destructive-foreground"}`}>
                    {rule.passed ? <Check className="size-2.5" strokeWidth={2.5} /> : <X className="size-2.5" strokeWidth={2.5} />}
                  </span>
                  <div>
                    <p className="text-[11px] font-medium">{rule.label}</p>
                    <p className={`mt-0.5 font-mono text-[10px] leading-4 ${rule.passed ? "text-muted-foreground" : "text-destructive"}`}>{rule.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t bg-card/65 p-5 sm:p-6 lg:border-l lg:border-t-0">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h4 className="text-[12px] font-semibold">Release policy</h4>
                <p className="mt-0.5 text-[11px] text-muted-foreground">Adjust the demo policy to see how the release decision changes. Changes are temporary and reset on refresh.</p>
              </div>
              <span className="rounded border bg-card px-2 py-1 font-mono text-[9px] text-muted-foreground">POLICY 04</span>
            </div>

            <div className="mb-5 rounded-lg border bg-background/80 p-3" aria-live="polite">
              <div className="flex items-center justify-between gap-3">
                <span className="text-[11px] font-medium">Candidate p95 TTFA</span>
                <span className="font-mono text-[12px] font-semibold">{CANDIDATE_P95} ms</span>
              </div>
              <div className="mt-2 flex items-center justify-between gap-3 text-[10px] text-muted-foreground">
                <span>Configured maximum</span>
                <span className="font-mono font-medium text-foreground">{maxLatency} ms</span>
              </div>
              <div className={`mt-2 rounded-md px-2.5 py-2 text-[10px] font-medium ${latencyWithinBudget ? "bg-success-soft text-success" : "bg-diff-delete text-destructive"}`}>
                {latencyWithinBudget
                  ? `${latencyHeadroom} ms of headroom · within budget`
                  : `${Math.abs(latencyHeadroom)} ms over budget · latency rule fails`}
              </div>
            </div>

            <div className="space-y-6">
              <label className="block">
                <span className="flex items-center justify-between gap-3">
                  <span className="text-[12px] font-medium">Max p95 TTFA</span>
                  <span className="rounded-md border bg-card px-2 py-1 font-mono text-[12px] font-semibold">{maxLatency} ms</span>
                </span>
                <input
                  type="range"
                  min="400"
                  max="800"
                  step="10"
                  value={maxLatency}
                  onChange={(event) => onMaxLatencyChange(Number(event.target.value))}
                  className="focus-ring mt-4 h-1.5 w-full cursor-pointer"
                  aria-label="Maximum p95 latency in milliseconds"
                />
                <span className="mt-2 flex justify-between font-mono text-[9px] text-muted-foreground"><span>400 ms</span><span>800 ms</span></span>
              </label>

              <label className="block">
                <span className="flex items-center justify-between gap-3">
                  <span className="text-[12px] font-medium">Max Slice WER Regression</span>
                  <span className="rounded-md border bg-card px-2 py-1 font-mono text-[12px] font-semibold">+{maxRegression.toFixed(1)}%</span>
                </span>
                <input
                  type="range"
                  min="0"
                  max="3"
                  step="0.1"
                  value={maxRegression}
                  onChange={(event) => onMaxRegressionChange(Number(event.target.value))}
                  className="focus-ring mt-4 h-1.5 w-full cursor-pointer"
                  aria-label="Maximum slice WER regression percentage"
                />
                <span className="mt-2 flex justify-between font-mono text-[9px] text-muted-foreground"><span>0.0%</span><span>3.0%</span></span>
              </label>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="kpi-heading">
        <div className="mb-3 flex items-center justify-between">
          <h3 id="kpi-heading" className="text-[12px] font-semibold">Candidate delta summary</h3>
          <span className="font-mono text-[9px] tracking-wide text-muted-foreground">WER CALCULATED FROM SLICE FIXTURES · OTHER KPIs ILLUSTRATIVE</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {kpis.map((kpi) => {
            const Icon = kpi.icon;
            const improved = kpi.note === "improved";
            const DeltaIcon = kpi.direction === "up" ? ArrowUpRight : ArrowDownRight;
            return (
              <article key={kpi.label} className="rounded-xl border bg-card p-4 card-shadow">
                <div className="flex min-h-8 items-start justify-between gap-2">
                  <h4 className="max-w-[210px] text-[11px] font-medium leading-4 text-muted-foreground">{kpi.label}</h4>
                  <Icon className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.7} aria-hidden="true" />
                </div>
                <div className="mt-4 flex flex-wrap items-end justify-between gap-2">
                  <span className="font-mono text-[26px] font-semibold leading-none tracking-[-0.05em]">{kpi.candidate}</span>
                  <span className={`inline-flex items-center gap-0.5 rounded-full px-2 py-1 font-mono text-[10px] font-medium ${improved ? "bg-success-soft text-success" : "bg-diff-delete text-destructive"}`}>
                    <DeltaIcon className="size-3" aria-hidden="true" />
                    {kpi.delta} {kpi.note}
                  </span>
                </div>
                <div className="mt-4 flex items-center gap-2 border-t pt-3 font-mono text-[9px] text-muted-foreground">
                  <span>BASELINE</span><span className="font-semibold text-foreground">{kpi.baseline}</span>
                  <span className="ml-auto">CANDIDATE</span><span className="font-semibold text-foreground">{kpi.candidate}</span>
                </div>
              </article>
            );
          })}
        </div>
        <p className="mt-2 text-[10px] leading-4 text-muted-foreground">WER is weighted by each slice's represented sample count, not by the number of reference words. It should be read as a slice-weighted estimate; the prototype does not contain the per-utterance corpus needed to calculate exact aggregate WER. Turn-taking, diarization, and p95 TTFA remain independently authored illustrative KPI fixtures.</p>
      </section>

      <section aria-labelledby="slice-heading" className="overflow-hidden rounded-xl border bg-card card-shadow">
        <div className="flex flex-col gap-1 border-b px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div>
            <h3 id="slice-heading" className="text-[13px] font-semibold">Slice breakdown</h3>
            <p className="mt-0.5 text-[11px] text-muted-foreground">Illustrative slice-level WER and latency comparisons. WER = word error rate; positive delta means more errors.</p>
          </div>
          <span className="font-mono text-[9px] text-muted-foreground">650 REPRESENTED FIXTURE SAMPLES · NO CI CALCULATED</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] border-collapse text-left">
            <thead>
              <tr className="border-b bg-background font-mono text-[9px] tracking-[0.08em] text-muted-foreground">
                <th className="px-5 py-3 font-medium">EVALUATION SLICE</th>
                <th className="px-4 py-3 text-right font-medium">SAMPLES</th>
                <th className="px-4 py-3 text-right font-medium">BASELINE WER</th>
                <th className="px-4 py-3 text-right font-medium">CANDIDATE WER</th>
                <th className="px-4 py-3 text-right font-medium">Δ WER</th>
                <th className="px-4 py-3 text-right font-medium">p95 TTFA</th>
                <th className="px-5 py-3 text-right font-medium">STATUS</th>
              </tr>
            </thead>
            <tbody>
              {sliceSummaries.map((slice) => {
                const delta = Math.round((slice.candidateWer - slice.baselineWer) * 10) / 10;
                const improved = delta <= 0;
                return (
                  <tr key={slice.id} className="border-b last:border-0 hover:bg-background/70">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <span className={`size-1.5 shrink-0 rounded-full ${improved ? "bg-success" : "bg-destructive"}`} aria-hidden="true" />
                        <span className="text-[12px] font-medium">{slice.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-right font-mono text-[11px] text-muted-foreground">{slice.samples}</td>
                    <td className="px-4 py-4 text-right font-mono text-[11px] text-muted-foreground">{slice.baselineWer.toFixed(1)}%</td>
                    <td className="px-4 py-4 text-right font-mono text-[11px] font-semibold">{slice.candidateWer.toFixed(1)}%</td>
                    <td className={`px-4 py-4 text-right font-mono text-[11px] font-semibold ${improved ? "text-success" : "text-destructive"}`}>{delta > 0 ? "+" : ""}{delta.toFixed(1)}%</td>
                    <td className="px-4 py-4 text-right">
                      <span className="font-mono text-[11px] font-medium">{slice.candidateLatency} ms</span>
                      <span className="ml-1.5 font-mono text-[9px] text-muted-foreground">/ {slice.baselineLatency}</span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-medium ${improved ? "bg-success-soft text-success" : "bg-diff-delete text-destructive"}`}>
                        {improved ? <CheckCircle2 className="size-3" /> : <ArrowUpRight className="size-3" />}
                        {improved ? "Improved" : "Regression"}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="border-t bg-background px-5 py-2.5 font-mono text-[9px] text-muted-foreground">
          p95 TTFA shown as CANDIDATE ms / BASELINE ms · WER delta = candidate − baseline
        </div>
      </section>
    </div>
  );
}
