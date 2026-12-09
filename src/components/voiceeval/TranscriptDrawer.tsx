import { useEffect, useMemo, useRef, useState } from "react";
import { Bookmark, Check, Clock3, Pause, Play, X } from "lucide-react";

import { BASELINE, CANDIDATE } from "@/data/eval-data";
import { diffWords, formatDuration, type DiffPart, type EvalCase, type FailureCategory, type ProbeReview, type ReviewDisposition, type ReviewStatus } from "@/lib/eval-logic";

interface TranscriptDrawerProps {
  evalCase: EvalCase | null;
  isQueued: boolean;
  onToggleQueued: (id: string) => void;
  onClose: () => void;
}

function TranscriptDiff({ reference, hypothesis }: { reference: string; hypothesis: string }) {
  const parts = useMemo(() => diffWords(reference, hypothesis), [reference, hypothesis]);

  return (
    <p className="whitespace-pre-wrap font-mono text-[11px] leading-6 tracking-[-0.015em]">
      {parts.map((part, index) => {
        const next = parts[index + 1];
        const numericPunctuation = /^[.:]$/.test(part.text) && Boolean(next && /^\d/.test(next.text));
        const noSpaceAfter = !next || /^[,.!?;:)%\]}]/.test(next.text) || /^[—–-]/.test(part.text) || /[(/[{]$/.test(part.text) || numericPunctuation;
        return (
          <span key={`${part.text}-${index}`}>
            <DiffToken part={part} />
            {noSpaceAfter ? "" : " "}
          </span>
        );
      })}
    </p>
  );
}

function DiffToken({ part }: { part: DiffPart }) {
  if (part.type === "deletion") {
    return <span className="rounded bg-diff-delete px-0.5 text-destructive line-through decoration-destructive/60" title="Present in ground truth, missing from output">{part.text}</span>;
  }
  if (part.type === "insertion") {
    return <span className="rounded bg-diff-insert px-0.5 text-success" title="Extra word inserted in output">{part.text}</span>;
  }
  if (part.type === "substitution") {
    return <span className="rounded bg-diff-substitute px-1 py-0.5 text-warning" title="Ground truth → model output">{part.text}</span>;
  }
  return <span>{part.text}</span>;
}

function Waveform({ evalCase }: { evalCase: EvalCase }) {
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const bars = useMemo(
    () => Array.from({ length: 64 }, (_, index) => 22 + Math.abs(Math.sin(index * 1.71 + evalCase.duration) * 48) + Math.abs(Math.cos(index * 0.43) * 20)),
    [evalCase.duration],
  );

  useEffect(() => {
    setPlaying(false);
    setCurrentTime(0);
  }, [evalCase.id]);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setCurrentTime((time) => Math.min(evalCase.duration, time + 0.1));
    }, 100);
    return () => window.clearInterval(timer);
  }, [playing, evalCase.duration]);

  useEffect(() => {
    if (currentTime >= evalCase.duration) setPlaying(false);
  }, [currentTime, evalCase.duration]);

  return (
    <div className="rounded-lg border bg-background p-3">
      <p className="mb-2 text-[10px] leading-4 text-muted-foreground">Simulated audio timeline · no audio recording is attached or played. The waveform and timer illustrate probe duration only.</p>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => {
            if (currentTime >= evalCase.duration) setCurrentTime(0);
            setPlaying((value) => !value);
          }}
          className="focus-ring flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-transform hover:scale-105"
          aria-label={playing ? "Pause simulated timeline" : "Play simulated timeline"}
        >
          {playing ? <Pause className="size-3.5 fill-current" /> : <Play className="ml-0.5 size-3.5 fill-current" />}
        </button>
        <div className="relative flex h-12 min-w-0 flex-1 items-center gap-[2px] overflow-hidden">
          <div className="pointer-events-none flex h-full w-full items-center gap-[2px]" aria-hidden="true">
            {bars.map((height, index) => {
              const played = index / bars.length <= currentTime / evalCase.duration;
              return (
                <span
                  key={index}
                  className={`min-w-0 flex-1 rounded-full transition-colors ${played ? "bg-info" : "bg-border"}`}
                  style={{ height: `${height}%` }}
                />
              );
            })}
          </div>
          <input
            type="range"
            min="0"
            max={evalCase.duration}
            step="0.1"
            value={currentTime}
            onChange={(event) => setCurrentTime(Number(event.target.value))}
            className="focus-ring absolute inset-0 h-full w-full cursor-pointer opacity-0"
            aria-label="Seek simulated audio"
          />
        </div>
        <span className="w-[76px] shrink-0 text-right font-mono text-[9px] text-muted-foreground">
          {formatDuration(currentTime)} / {formatDuration(evalCase.duration)}
        </span>
      </div>
    </div>
  );
}

export function TranscriptDrawer({ evalCase, isQueued, onToggleQueued, review, onUpdateReview, onClose }: TranscriptDrawerProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);\n  const currentReview: ProbeReview = review ?? { category: "", status: "Needs review", owner: "", note: "", disposition: "" };\n  const patchReview = (patch: Partial<ProbeReview>) => { if (evalCase) onUpdateReview(evalCase.id, { ...currentReview, ...patch }); };

  useEffect(() => {
    if (!evalCase) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
        return;
      }
      if (event.key === "Tab") {
        const dialog = document.querySelector<HTMLElement>('[role="dialog"][aria-labelledby="drawer-title"]');
        const focusable = dialog?.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])');
        if (!focusable?.length) return;
        const first = focusable[0]!;
        const last = focusable[focusable.length - 1]!;
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKey);
      previousFocus?.focus();
    };
  }, [evalCase, onClose]);

  if (!evalCase) return null;
  const candidateTotal = evalCase.candidateVad + evalCase.candidateInference;
  const baselineTotal = evalCase.baselineVad + evalCase.baselineInference;

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-labelledby="drawer-title">
      <button type="button" className="animate-overlay-in absolute inset-0 h-full w-full cursor-default bg-foreground/25 backdrop-blur-[1px]" onClick={onClose} aria-label="Close transcript inspector" tabIndex={-1} />
      <aside className="animate-drawer-in drawer-shadow absolute inset-y-0 right-0 flex w-full max-w-[580px] flex-col border-l bg-card">
        <div className="flex items-start gap-3 border-b px-5 py-4">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] font-semibold text-info">{evalCase.id}</span>
              <span className="rounded border bg-background px-1.5 py-0.5 font-mono text-[9px] text-muted-foreground">{evalCase.language}</span>
            </div>
            <h2 id="drawer-title" className="mt-1 text-[17px] font-semibold tracking-[-0.015em]">{evalCase.title}</h2>
          </div>
          <button ref={closeButtonRef} type="button" onClick={onClose} className="focus-ring flex size-8 shrink-0 items-center justify-center rounded-md border bg-background text-muted-foreground hover:text-foreground" aria-label="Close inspector">
            <X className="size-4" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
          <Waveform evalCase={evalCase} />

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border bg-background px-3 py-2.5 font-mono text-[9px] text-muted-foreground">
            <span className="font-semibold text-foreground">DIFF LEGEND</span>
            <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-sm bg-diff-delete" />Missing from output</span>
            <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-sm bg-diff-insert" />Extra in output</span>
            <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-sm bg-diff-substitute" />Ground truth → output</span>
          </div>

          <section>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="font-mono text-[9px] font-semibold tracking-[0.12em] text-muted-foreground">GROUND TRUTH</h3>
              <span className="font-mono text-[9px] text-muted-foreground">REFERENCE TEXT</span>
            </div>
            <p className="rounded-lg border bg-background p-3.5 font-mono text-[11px] leading-6">{evalCase.groundTruth}</p>
          </section>

          <section>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="font-mono text-[9px] font-semibold tracking-[0.12em] text-muted-foreground">BASELINE · {BASELINE}</h3>
              <span className="rounded bg-secondary px-1.5 py-0.5 font-mono text-[9px] font-medium">{evalCase.baselineWer.toFixed(1)}% WER</span>
            </div>
            <div className="rounded-lg border p-3.5">
              <TranscriptDiff reference={evalCase.groundTruth} hypothesis={evalCase.baseline} />
            </div>
          </section>

          <section>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="font-mono text-[9px] font-semibold tracking-[0.12em] text-info">CANDIDATE · {CANDIDATE}</h3>
              <span className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-medium ${evalCase.candidateWer > evalCase.baselineWer ? "bg-diff-delete text-destructive" : "bg-success-soft text-success"}`}>{evalCase.candidateWer.toFixed(1)}% WER</span>
            </div>
            <div className="rounded-lg border border-info/25 bg-info-soft/35 p-3.5">
              <TranscriptDiff reference={evalCase.groundTruth} hypothesis={evalCase.candidate} />
            </div>
          </section>

          <section className="rounded-lg border">
            <div className="flex items-center gap-2 border-b bg-background px-3.5 py-3">
              <Clock3 className="size-3.5 text-muted-foreground" />
              <h3 className="text-[11px] font-semibold">Latency breakdown</h3>
              <span className="ml-auto font-mono text-[9px] text-muted-foreground">PROBE TIMING</span>
            </div>
            <div className="grid sm:grid-cols-2">
              {[
                { label: `Candidate · ${CANDIDATE}`, vad: evalCase.candidateVad, inference: evalCase.candidateInference, total: candidateTotal },
                { label: `Baseline · ${BASELINE}`, vad: evalCase.baselineVad, inference: evalCase.baselineInference, total: baselineTotal },
              ].map((model, index) => (
                <div key={model.label} className={`p-3.5 ${index === 0 ? "border-b sm:border-b-0 sm:border-r" : ""}`}>
                  <p className="font-mono text-[9px] font-medium text-muted-foreground">{model.label}</p>
                  <dl className="mt-3 space-y-2 text-[10px]">
                    <div className="flex justify-between gap-3"><dt className="text-muted-foreground">VAD Endpointing</dt><dd className="font-mono">{model.vad} ms</dd></div>
                    <div className="flex justify-between gap-3"><dt className="text-muted-foreground">ASR / LLM Inference</dt><dd className="font-mono">{model.inference} ms</dd></div>
                    <div className="flex justify-between gap-3 border-t pt-2 font-medium"><dt>Probe TTFA</dt><dd className="font-mono font-semibold">{model.total} ms</dd></div>
                  </dl>
                </div>
              ))}
            </div>
            <p className="border-t px-3.5 py-2.5 text-[10px] leading-4 text-muted-foreground">Illustrative per-probe fixture timing (VAD endpointing + inference). This is not a percentile measurement; checkpoint-level p95 TTFA is shown in the release gate.</p>
          </section>
        </div>

        <div className="border-t bg-background p-4">
          <button
            type="button"
            onClick={() => onToggleQueued(evalCase.id)}
            aria-pressed={isQueued}
            className={`focus-ring flex w-full items-center justify-center gap-2 rounded-md border px-4 py-2.5 text-[12px] font-medium transition-colors ${isQueued ? "border-info/25 bg-info-soft text-info" : "bg-primary text-primary-foreground hover:bg-primary/90"}`}
          >
            {isQueued ? <Check className="size-4" /> : <Bookmark className="size-4" />}
            {isQueued ? "Added to simulated curation queue" : "Add to simulated curation queue"}
          </button>
          <p className="mt-2 text-center text-[10px] text-muted-foreground">Local prototype state only: adds or removes this probe from the simulated queue. No dataset or training batch is created.</p>
        </div>
      </aside>
    </div>
  );
}
