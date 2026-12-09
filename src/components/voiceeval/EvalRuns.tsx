import { useMemo, useState } from "react";
import { ArrowUpRight, ChevronRight, ListFilter, Search, TriangleAlert } from "lucide-react";

import { evalCases, sliceLabels, sliceSummaries } from "@/data/eval-data";
import type { EvalCase, ProbeReview, SliceId } from "@/lib/eval-logic";

interface EvalRunsProps {
  onInspect: (evalCase: EvalCase) => void;
  reviews: Record<string, ProbeReview>;
}

type RegressionFilter = "all" | "regressions";
type SortMode = "default" | "regression" | "candidateWer" | "duration" | "latency";

export function EvalRuns({ onInspect, reviews }: EvalRunsProps) {
  const [regressionFilter, setRegressionFilter] = useState<RegressionFilter>("all");
  const [sliceFilter, setSliceFilter] = useState<"all" | SliceId>("all");
  const [query, setQuery] = useState("");
  const [sortMode, setSortMode] = useState<SortMode>("default");
  const regressionCount = evalCases.filter((item) => item.candidateWer > item.baselineWer).length;
  const hasActiveFilters = regressionFilter !== "all" || sliceFilter !== "all" || query.trim().length > 0 || sortMode !== "default";
  const clearFilters = () => { setQuery(""); setSliceFilter("all"); setRegressionFilter("all"); setSortMode("default"); };

  const filteredCases = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    const filtered = evalCases.filter((item) => {
      if (regressionFilter === "regressions" && item.candidateWer <= item.baselineWer) return false;
      if (sliceFilter !== "all" && item.slice !== sliceFilter) return false;
      if (normalizedQuery && !`${item.id} ${item.title} ${item.groundTruth} ${item.baseline} ${item.candidate} ${item.language}`.toLocaleLowerCase().includes(normalizedQuery)) return false;
      return true;
    });
    const score = (item: EvalCase): number => {
      switch (sortMode) {
        case "regression": return item.candidateWer - item.baselineWer;
        case "candidateWer": return item.candidateWer;
        case "duration": return item.duration;
        case "latency": return item.candidateVad + item.candidateInference;
        default: return 0;
      }
    };
    return [...filtered].sort((a, b) => sortMode === "default"
      ? evalCases.indexOf(a) - evalCases.indexOf(b)
      : score(b) - score(a) || a.id.localeCompare(b.id));
  }, [query, regressionFilter, sliceFilter, sortMode]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <div className="mb-1.5 flex items-center gap-2 font-mono text-[10px] font-medium tracking-[0.14em] text-info">
            <span className="size-1.5 rounded-full bg-info" aria-hidden="true" />
            TRANSCRIPT-LEVEL EVIDENCE
          </div>
          <h2 className="text-2xl font-semibold tracking-[-0.025em] sm:text-[28px]">Find the exact word that broke.</h2>
          <p className="mt-1.5 max-w-2xl text-[13px] leading-5 text-muted-foreground">
            Inspect illustrative adversarial probes and compare aligned transcripts. A regression means candidate WER is higher than baseline. Per-probe TTFA values are fixture timings, not p95 statistics; curation is a local simulated queue.
          </p>
        </div>
        <div className="flex flex-col gap-1.5 rounded-lg border bg-card px-3 py-2">
          <div className="flex items-center gap-2">
            <TriangleAlert className="size-4 text-destructive" aria-hidden="true" />
            <span className="text-[11px] text-muted-foreground">Candidate regressions</span>
            <span className="font-mono text-[12px] font-semibold text-destructive">{regressionCount} / {evalCases.length} probes</span>
          </div>
          <p className="text-[10px] leading-4 text-muted-foreground">
            Count across the full illustrative evaluation set; it does not change with filters.
          </p>
        </div>
      </div>

      <section className="overflow-hidden rounded-xl border bg-card card-shadow" aria-labelledby="runs-heading">
        <div className="flex flex-col gap-3 border-b p-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex items-center gap-2">
            <ListFilter className="size-4 text-muted-foreground" aria-hidden="true" />
            <h3 id="runs-heading" className="mr-2 text-[12px] font-semibold">Evaluation probes</h3>
            <div className="flex rounded-md border bg-background p-0.5">
              <button
                type="button"
                onClick={() => setRegressionFilter("all")}
                aria-pressed={regressionFilter === "all"}
                className={`focus-ring rounded px-2.5 py-1.5 text-[10px] font-medium transition-colors ${regressionFilter === "all" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
              >
                All <span className="ml-1 font-mono">{evalCases.length}</span>
              </button>
              <button
                type="button"
                onClick={() => setRegressionFilter("regressions")}
                aria-pressed={regressionFilter === "regressions"}
                className={`focus-ring rounded px-2.5 py-1.5 text-[10px] font-medium transition-colors ${regressionFilter === "regressions" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
              >
                Regressions Only <span className="ml-1 font-mono">{regressionCount}</span>
              </button>
            </div>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <label className="relative flex min-w-0 items-center">
              <Search className="pointer-events-none absolute left-2.5 size-3.5 text-muted-foreground" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search ID, any transcript, language…"
                aria-label="Search evaluation probes"
                className="focus-ring h-8 w-full rounded-md border bg-background pl-8 pr-3 text-[11px] placeholder:text-muted-foreground sm:w-64"
              />
            </label>
            <select value={sortMode} onChange={(event) => setSortMode(event.target.value as SortMode)} aria-label="Sort evaluation probes" className="focus-ring h-8 cursor-pointer rounded-md border bg-background px-2.5 text-[11px]">
              <option value="default">Default order</option>
              <option value="regression">Largest WER regression</option>
              <option value="candidateWer">Highest candidate WER</option>
              <option value="duration">Longest probe duration</option>
              <option value="latency">Highest candidate probe latency</option>
            </select>
            <select value={sliceFilter} onChange={(event) => setSliceFilter(event.target.value as "all" | SliceId)} aria-label="Filter by evaluation slice" className="focus-ring h-8 cursor-pointer rounded-md border bg-background px-2.5 text-[11px] sm:max-w-64">
              <option value="all">All slices</option>
              {sliceSummaries.map((slice) => <option key={slice.id} value={slice.id}>{slice.name}</option>)}
            </select>
          </div>
        </div>

        {hasActiveFilters && (
          <div className="flex flex-wrap items-center gap-2 border-b bg-background px-4 py-3" aria-label="Active filters">
            <span className="font-mono text-[9px] font-semibold tracking-wide text-muted-foreground">ACTIVE FILTERS</span>
            {regressionFilter === "regressions" && <span className="rounded-full border bg-card px-2.5 py-1 text-[10px]">Regressions only</span>}
            {sliceFilter !== "all" && <span className="rounded-full border bg-card px-2.5 py-1 text-[10px]">{sliceLabels[sliceFilter]}</span>}
            {query.trim() && <span className="max-w-full truncate rounded-full border bg-card px-2.5 py-1 text-[10px]">Search: “{query.trim()}”</span>}
            {sortMode !== "default" && <span className="rounded-full border bg-card px-2.5 py-1 text-[10px]">Sorted: {sortMode === "regression" ? "Largest WER regression" : sortMode === "candidateWer" ? "Highest candidate WER" : sortMode === "duration" ? "Longest duration" : "Highest probe latency"}</span>}
            <button type="button" onClick={clearFilters} className="focus-ring rounded text-[10px] font-medium text-info underline underline-offset-4">Clear filters</button>
          </div>
        )}
        <p className="border-b px-5 py-2 font-mono text-[9px] text-muted-foreground" aria-live="polite">SHOWING {filteredCases.length} OF {evalCases.length} PROBES</p>
        <div className="space-y-2 p-3 md:hidden">
          {filteredCases.map((item) => {
            const delta = Math.round((item.candidateWer - item.baselineWer) * 10) / 10;
            const regression = delta > 0;
            return (
              <button key={item.id} type="button" onClick={() => onInspect(item)} className="focus-ring w-full rounded-lg border bg-background p-3 text-left transition-colors hover:border-info/40 hover:bg-info-soft/20">
                <span className="flex items-start justify-between gap-3">
                  <span className="min-w-0"><span className="block font-mono text-[9px] font-medium text-info">{item.id} · {item.language}</span><span className="mt-1 block text-[12px] font-semibold">{item.title}</span></span>
                  <ChevronRight className="mt-1 size-4 shrink-0 text-muted-foreground" />
                </span>
                <span className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t pt-2 text-[10px]">
                  <span className="text-muted-foreground">{sliceLabels[item.slice]} · {item.duration.toFixed(1)}s</span>
                  <span className={regression ? "font-semibold text-destructive" : "font-semibold text-success"}>{regression ? "Regression" : delta < 0 ? "Improved" : "Stable"} · Δ {delta > 0 ? "+" : ""}{delta.toFixed(1)}% WER</span>
                </span>
                <span className="mt-1 block font-mono text-[10px] text-muted-foreground">Candidate WER {item.candidateWer.toFixed(1)}% · Probe TTFA {item.candidateVad + item.candidateInference} ms · {reviews[item.id]?.status ?? "Needs review"}</span>
              </button>
            );
          })}
        </div>
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[980px] border-collapse text-left">
            <thead>
              <tr className="border-b bg-background font-mono text-[9px] tracking-[0.08em] text-muted-foreground">
                <th className="px-5 py-3 font-medium">RUN / TEST CASE</th>
                <th className="px-4 py-3 font-medium">SLICE</th>
                <th className="px-4 py-3 text-right font-medium">DURATION</th>
                <th className="px-4 py-3 text-right font-medium">CANDIDATE WER</th>
                <th className="px-4 py-3 text-right font-medium">Δ WER</th>
                <th className="px-4 py-3 text-right font-medium">PROBE TTFA</th>
                <th className="px-4 py-3 text-right font-medium">REGRESSION</th>
                <th className="px-4 py-3 text-right font-medium">REVIEW</th>
                <th className="w-10 px-3 py-3"><span className="sr-only">Inspect</span></th>
              </tr>
            </thead>
            <tbody>
              {filteredCases.map((item) => {
                const delta = Math.round((item.candidateWer - item.baselineWer) * 10) / 10;
                const regression = delta > 0;
                const totalLatency = item.candidateVad + item.candidateInference;
                return (
                  <tr
                    key={item.id}
                    tabIndex={0}
                    aria-label={`Inspect ${item.id}: ${item.title}`}
                    onClick={() => onInspect(item)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        onInspect(item);
                      }
                    }}
                    className="group cursor-pointer border-b transition-colors last:border-0 hover:bg-info-soft/25 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                  >
                    <td className="px-5 py-3.5">
                      <span className="font-mono text-[9px] font-medium text-info">{item.id}</span>
                      <span className="mt-0.5 block text-[12px] font-medium group-hover:text-info">{item.title}</span>
                      <span className="mt-0.5 block text-[10px] text-muted-foreground">{item.language}</span>
                    </td>
                    <td className="max-w-52 px-4 py-3.5 text-[10px] leading-4 text-muted-foreground">{sliceLabels[item.slice]}</td>
                    <td className="px-4 py-3.5 text-right font-mono text-[10px] text-muted-foreground">{item.duration.toFixed(1)}s</td>
                    <td className="px-4 py-3.5 text-right font-mono text-[11px] font-semibold">{item.candidateWer.toFixed(1)}%</td>
                    <td className={`px-4 py-3.5 text-right font-mono text-[11px] font-semibold ${regression ? "text-destructive" : "text-success"}`}>{delta > 0 ? "+" : ""}{delta.toFixed(1)}%</td>
                    <td className="px-4 py-3.5 text-right font-mono text-[10px]">{totalLatency} ms</td>
                    <td className="px-4 py-3.5 text-right">
                      <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-medium ${regression ? "bg-diff-delete text-destructive" : "bg-success-soft text-success"}`}>
                        {regression && <ArrowUpRight className="size-3" />}
                        {regression ? "Regression" : delta < 0 ? "Improved" : "Stable"}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right"><span className={`rounded-full border px-2 py-1 text-[9px] ${reviews[item.id]?.status === "Reviewed" ? "text-success" : reviews[item.id]?.status === "In review" ? "text-info" : "text-muted-foreground"}`}>{reviews[item.id]?.status ?? "Needs review"}</span></td>
                    <td className="px-3 py-3.5"><ChevronRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-info" /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {filteredCases.length === 0 && (
          <div className="border-b px-5 py-12 text-center">
            <Search className="mx-auto size-5 text-muted-foreground" />
            <p className="mt-3 text-[12px] font-medium">No probes match these filters</p>
            <button type="button" onClick={clearFilters} className="focus-ring mt-2 rounded text-[11px] font-medium text-info underline underline-offset-4">Clear all filters</button>
          </div>
        )}
        <div className="flex items-center justify-between border-t bg-background px-5 py-2.5 font-mono text-[9px] text-muted-foreground">
          <span>SELECT ANYWHERE ON A PROBE ROW TO INSPECT</span>
        </div>
      </section>
    </div>
  );
}
