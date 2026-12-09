import { useEffect, useRef, useState } from "react";
import {
  AudioLines,
  Braces,
  CheckCircle2,
  CircleDollarSign,
  FlaskConical,
  Gauge,
  Mic,
  Play,
  RefreshCw,
  SearchCheck,
  Square,
  UsersRound,
} from "lucide-react";

import { referencePrompts } from "@/data/eval-data";
import { calculateWer, type WerResult } from "@/lib/eval-logic";

interface SpeechRecognitionAlternativeLike { transcript: string }
interface SpeechRecognitionResultLike { 0: SpeechRecognitionAlternativeLike; isFinal: boolean }
interface SpeechRecognitionEventLike extends Event {
  results: { length: number; [index: number]: SpeechRecognitionResultLike };
}
interface SpeechRecognitionErrorLike extends Event { error: string }
interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}
type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

const workflowSteps = [
  {
    number: "01",
    title: "Development & Checkpoint Evals",
    role: "RESEARCH",
    icon: FlaskConical,
    body: "Run every candidate against a frozen, representative suite. Compare quality and responsiveness before a checkpoint enters a release review.",
    output: "Signed checkpoint scorecard",
  },
  {
    number: "02",
    title: "Slice Regression Triage",
    role: "FORWARD-DEPLOYED ENGINEERING",
    icon: SearchCheck,
    body: "Localize failures by language, acoustics, turn-taking, and entity density. Inspect word-level evidence instead of chasing aggregate averages.",
    output: "Owned regression with repro probe",
  },
  {
    number: "03",
    title: "Curated Dataset Loop",
    role: "RESEARCH + FDE",
    icon: RefreshCw,
    body: "Promote high-value failures into human review, remove near-duplicates, and feed verified examples back into training and the frozen eval suite.",
    output: "Versioned curation batch",
  },
  {
    number: "04",
    title: "Platform SLAs",
    role: "PRODUCT",
    icon: Gauge,
    body: "Make release health operable with turnaround budgets, regression detection quality, and a visible unit cost for every evaluation run.",
    output: "Shared release contract",
  },
];

export function LiveSandbox() {
  const [selectedId, setSelectedId] = useState(referencePrompts[0]!.id);
  const [recording, setRecording] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [result, setResult] = useState<WerResult | null>(null);
  const [provisionalResult, setProvisionalResult] = useState<WerResult | null>(null);
  const [isFinalResult, setIsFinalResult] = useState(false);
  const [resultStatus, setResultStatus] = useState<"idle" | "provisional" | "final" | "incomplete">("idle");
  const [latency, setLatency] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState("");
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const simulationTimerRef = useRef<number | null>(null);
  const startTimeRef = useRef(0);
  const latestTranscriptRef = useRef("");
  const recognitionFinalRef = useRef(false);
  const selected = referencePrompts.find((prompt) => prompt.id === selectedId) ?? referencePrompts[0]!;

  useEffect(() => {
    if (!recording) return;
    const timer = window.setInterval(() => setElapsed(Math.round(performance.now() - startTimeRef.current)), 100);
    return () => window.clearInterval(timer);
  }, [recording]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      if (simulationTimerRef.current !== null) window.clearTimeout(simulationTimerRef.current);
    };
  }, []);

  function resetResult() {
    setTranscript("");
    setResult(null);
    setProvisionalResult(null);
    setIsFinalResult(false);
    setResultStatus("idle");
    latestTranscriptRef.current = "";
    recognitionFinalRef.current = false;
    setLatency(null);
    setElapsed(0);
    setError("");
  }

  function selectPrompt(id: string) {
    recognitionRef.current?.stop();
    if (simulationTimerRef.current !== null) window.clearTimeout(simulationTimerRef.current);
    setRecording(false);
    setSimulating(false);
    setSelectedId(id);
    resetResult();
  }

  function startRecording() {
    setError("");
    const Recognition = window.SpeechRecognition ?? window.webkitSpeechRecognition;
    if (!Recognition) {
      setError("Live speech recognition is not available in this browser. Use the simulated sample for a fully scored run.");
      return;
    }

    resetResult();
    const recognition = new Recognition();
    recognitionRef.current = recognition;
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = "en-US";
    startTimeRef.current = performance.now();

    recognition.onresult = (event) => {
      let finalText = "";
      let interimText = "";
      for (let index = 0; index < event.results.length; index += 1) {
        const item = event.results[index]!;
        if (item.isFinal) finalText += `${item[0].transcript} `;
        else interimText += `${item[0].transcript} `;
      }
      const finalTranscript = finalText.trim();
      const visibleTranscript = [finalTranscript, interimText.trim()].filter(Boolean).join(" ");
      setTranscript(visibleTranscript);
      latestTranscriptRef.current = visibleTranscript;
      setProvisionalResult(visibleTranscript ? calculateWer(selected.prompt, visibleTranscript) : null);
      setLatency(Math.round(performance.now() - startTimeRef.current));
      if (finalTranscript && !interimText.trim()) {
        setResult(calculateWer(selected.prompt, finalTranscript));
        setProvisionalResult(null);
        setIsFinalResult(true);
        setResultStatus("final");
        recognitionFinalRef.current = true;
      } else {
        setResult(null);
        setIsFinalResult(false);
        setResultStatus(visibleTranscript ? "provisional" : "idle");
      }
    };
    recognition.onerror = (event) => {
      const message = event.error === "not-allowed"
        ? "Microphone access was not granted. Allow access in your browser, or run the simulated sample."
        : `Speech recognition stopped (${event.error}). You can retry or run the simulated sample.`;
      setError(message);
      setRecording(false);
    };
    recognition.onend = () => {
      setRecording(false);
      setLatency(Math.round(performance.now() - startTimeRef.current));
      if (recognitionFinalRef.current) return;

      const lastTranscript = latestTranscriptRef.current.trim();
      if (lastTranscript) {
        // Keep the last interim transcript visible and scored, but do not present it as final.
        setTranscript(lastTranscript);
        setResult(null);
        setProvisionalResult(calculateWer(selected.prompt, lastTranscript));
        setIsFinalResult(false);
        setResultStatus("incomplete");
      } else {
        setProvisionalResult(null);
        setResultStatus("idle");
      }
    };

    try {
      recognition.start();
      setRecording(true);
    } catch {
      setError("The microphone could not start. Check browser permissions or use the simulated sample.");
      setRecording(false);
    }
  }

  function stopRecording() {
    recognitionRef.current?.stop();
    setRecording(false);
  }

  function runSimulation() {
    recognitionRef.current?.stop();
    resetResult();
    setRecording(false);
    setSimulating(true);
    startTimeRef.current = performance.now();
    simulationTimerRef.current = window.setTimeout(() => {
      setTranscript(selected.simulated);
      setResult(calculateWer(selected.prompt, selected.simulated));
      setIsFinalResult(true);
      setResultStatus("final");
      setLatency(selected.latency);
      setElapsed(selected.latency);
      setSimulating(false);
      simulationTimerRef.current = null;
    }, 850);
  }

  const displayLatency = recording ? elapsed : latency;

  return (
    <div className="space-y-5">
      <div>
        <div className="mb-1.5 flex items-center gap-2 font-mono text-[10px] font-medium tracking-[0.14em] text-info">
          <span className="size-1.5 rounded-full bg-info" aria-hidden="true" />
          LIVE PROBE + ILLUSTRATIVE OPERATING MODEL
        </div>
        <h2 className="text-2xl font-semibold tracking-[-0.025em] sm:text-[28px]">Hear the failure. Score it immediately.</h2>
        <p className="mt-1.5 max-w-2xl text-[13px] leading-5 text-muted-foreground">
          Try browser speech recognition against a reference prompt. This is a diagnostic of your browser's recognition service—not a test of the selected candidate checkpoint or David AI model. The simulated option shows a preset transcript and latency example without capturing speech.
        </p>
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-[1.25fr_0.9fr]">
        <section className="overflow-hidden rounded-xl border bg-card card-shadow" aria-labelledby="sandbox-heading">
          <div className="flex items-center justify-between border-b px-5 py-4">
            <div className="flex items-center gap-2.5">
              <div className="flex size-8 items-center justify-center rounded-lg bg-info-soft text-info"><AudioLines className="size-4" /></div>
              <div>
                <h3 id="sandbox-heading" className="text-[13px] font-semibold">Browser Speech Recognition Probe</h3>
                <p className="mt-0.5 text-[10px] text-muted-foreground">Browser Web Speech API · local WER calculation</p>
              </div>
            </div>
            <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[9px] ${recording ? "bg-diff-delete text-destructive" : "bg-secondary text-muted-foreground"}`}>
              <span className={`size-1.5 rounded-full ${recording ? "animate-record-pulse bg-destructive" : "bg-muted-foreground"}`} />
              {recording ? "LISTENING" : simulating ? "SCORING" : "READY"}
            </span>
          </div>

          <div className="space-y-5 p-5">
            <fieldset>
              <legend className="mb-2.5 text-[11px] font-medium">1. Choose a tricky reference prompt</legend>
              <div className="grid gap-2 lg:grid-cols-3">
                {referencePrompts.map((prompt) => {
                  const active = selectedId === prompt.id;
                  return (
                    <label key={prompt.id} className={`cursor-pointer rounded-lg border p-3 transition-colors ${active ? "border-info/40 bg-info-soft/45" : "bg-background hover:bg-secondary/60"}`}>
                      <span className="flex items-center gap-2">
                        <input type="radio" name="reference-prompt" value={prompt.id} checked={active} onChange={() => selectPrompt(prompt.id)} className="focus-ring size-3 accent-info" />
                        <span className={`text-[10px] font-semibold ${active ? "text-info" : ""}`}>{prompt.label}</span>
                      </span>
                      <span className="mt-2 block text-[10px] leading-4 text-muted-foreground">{prompt.prompt}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <div>
              <div className="mb-2.5 flex items-center justify-between">
                <h4 className="text-[11px] font-medium">2. Capture or simulate speech</h4>
                {displayLatency !== null && <span className="font-mono text-[10px] text-muted-foreground">{displayLatency} ms elapsed</span>}
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={recording ? stopRecording : startRecording}
                  disabled={simulating}
                  className={`focus-ring flex flex-1 items-center justify-center gap-2 rounded-md px-4 py-2.5 text-[12px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${recording ? "bg-destructive text-destructive-foreground" : "bg-primary text-primary-foreground hover:bg-primary/90"}`}
                >
                  {recording ? <Square className="size-3.5 fill-current" /> : <Mic className="size-4" />}
                  {recording ? "Stop Recording" : "Record Live Mic"}
                </button>
                <button
                  type="button"
                  onClick={runSimulation}
                  disabled={recording || simulating}
                  className="focus-ring flex flex-1 items-center justify-center gap-2 rounded-md border bg-card px-4 py-2.5 text-[12px] font-medium hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {simulating ? <RefreshCw className="size-4 animate-spin" /> : <Play className="size-3.5" />}
                  {simulating ? "Running Voice Sample…" : "Run Simulated Voice Sample"}
                </button>
              </div>
              <p className="mt-2 text-[10px] leading-4 text-muted-foreground">Live mode uses your browser's Web Speech Recognition implementation. Audio processing and transmission depend on your browser, platform, and settings; this workbench cannot guarantee that audio stays on your device. WER is calculated in this page. The simulated option uses a preset transcript and latency fixture—no speech is captured.</p>
              {error && <p role="alert" className="mt-3 rounded-md border border-destructive/20 bg-diff-delete px-3 py-2 text-[11px] leading-4 text-destructive">{error}</p>}
            </div>

            <div className="rounded-xl border bg-background p-4 sm:p-5">
              <div className="flex items-center justify-between">
                <h4 className="text-[11px] font-medium">3. Browser recognition result</h4>
                <span className="flex items-center gap-2"><span className="font-mono text-[9px] text-muted-foreground">WER = (S + D + I) / N</span>{result && <button type="button" onClick={resetResult} className="focus-ring rounded border px-2 py-1 text-[9px] font-medium text-info hover:bg-info-soft">Reset result</button>}</span>
              </div>
              {result || provisionalResult ? (
                <>
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <div className="rounded-lg border bg-card p-4">
                      <p className="font-mono text-[9px] tracking-wider text-muted-foreground">{resultStatus === "final" ? "FINAL WORD ERROR RATE" : resultStatus === "incomplete" ? "INCOMPLETE WORD ERROR RATE" : "PROVISIONAL WORD ERROR RATE"}</p>
                      <p className={`mt-2 font-mono text-3xl font-semibold tracking-[-0.05em] ${(result ?? provisionalResult)!.wer === 0 ? "text-success" : (result ?? provisionalResult)!.wer > 15 ? "text-destructive" : "text-warning"}`}>{(result ?? provisionalResult)!.wer.toFixed(1)}%</p>
                      <p className="mt-1 font-mono text-[9px] text-muted-foreground">{(result ?? provisionalResult)!.referenceWords} REFERENCE WORDS · {resultStatus === "final" ? "FINALIZED" : resultStatus === "incomplete" ? "INCOMPLETE · NOT FINALIZED" : "INTERIM, MAY CHANGE"}</p>
                    </div>
                    <div className="rounded-lg border bg-card p-4">
                      <p className="font-mono text-[9px] tracking-wider text-muted-foreground">BROWSER RECOGNITION TURNAROUND</p>
                      <p className="mt-2 font-mono text-3xl font-semibold tracking-[-0.05em]">{latency ?? elapsed}<span className="ml-1 text-sm font-normal">ms</span></p>
                      <p className="mt-1 font-mono text-[9px] text-muted-foreground">Live: browser API elapsed · Simulated: preset fixture · not candidate-model TTFA</p>
                    </div>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    {([["Substitutions", (result ?? provisionalResult)!.substitutions, "text-warning"], ["Deletions", (result ?? provisionalResult)!.deletions, "text-destructive"], ["Insertions", (result ?? provisionalResult)!.insertions, "text-success"]] as const).map(([label, value, color]) => (
                      <div key={String(label)} className="rounded-md border bg-card px-3 py-2 text-center">
                        <span className={`font-mono text-[14px] font-semibold ${color}`}>{value}</span>
                        <span className="ml-1.5 text-[9px] text-muted-foreground">{label}</span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 rounded-lg border bg-card p-3.5">
                    <p className="font-mono text-[9px] tracking-wider text-muted-foreground">RECOGNIZED TRANSCRIPT · {resultStatus === "final" ? "FINAL" : resultStatus === "incomplete" ? "INCOMPLETE" : "PROVISIONAL"}</p>
                    <p className="mt-2 font-mono text-[11px] leading-6">“{transcript}”</p>
                  </div>
                </>
              ) : (
                <div className="mt-4 rounded-lg border border-dashed bg-card px-4 py-8 text-center">
                  <AudioLines className={`mx-auto size-6 ${simulating ? "animate-record-pulse text-info" : "text-muted-foreground"}`} />
                  <p className="mt-3 text-[12px] font-medium">{simulating ? "Scoring acoustic and linguistic errors…" : recording ? "Speak naturally — interim words appear provisionally; if recognition stops before final output, the last score remains marked incomplete." : "Ready for a voice sample"}</p>
                  <p className="mx-auto mt-1 max-w-sm text-[10px] leading-4 text-muted-foreground">Your WER, edit counts, recognized transcript, and turnaround latency will appear here.</p>
                </div>
              )}
            </div>
          </div>
        </section>

        <section className="overflow-hidden rounded-xl border bg-card card-shadow" aria-labelledby="pm-lens-heading">
          <div className="border-b px-5 py-4">
            <div className="mb-2 inline-flex rounded bg-info-soft px-2 py-1 font-mono text-[9px] font-semibold tracking-wider text-info">PROPOSED · ILLUSTRATIVE OPERATING MODEL</div>
            <p className="mb-3 text-[10px] leading-4 text-muted-foreground">This section describes a product vision for an evaluation lifecycle. Scorecards, curation batches, training feedback, and release contracts shown below are proposed outputs—not capabilities implemented or connected in this prototype.</p>
            <div className="flex items-center gap-2.5">
              <div className="flex size-8 items-center justify-center rounded-lg bg-secondary text-foreground"><Braces className="size-4" /></div>
              <div>
                <h3 id="pm-lens-heading" className="text-[13px] font-semibold">PM Evals Architecture Notes</h3>
                <p className="mt-0.5 text-[10px] text-muted-foreground">From model checkpoint to operational release contract</p>
              </div>
            </div>
          </div>
          <div className="space-y-0 px-5">
            {workflowSteps.map((step, index) => {
              const Icon = step.icon;
              return (
                <article key={step.number} className="relative flex gap-3.5 py-5">
                  {index < workflowSteps.length - 1 && <span className="absolute bottom-0 left-[15px] top-12 w-px bg-border" aria-hidden="true" />}
                  <div className="relative z-10 flex size-8 shrink-0 items-center justify-center rounded-lg border bg-background text-muted-foreground"><Icon className="size-3.5" /></div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[9px] text-muted-foreground">{step.number}</span>
                      <h4 className="text-[12px] font-semibold">{step.title}</h4>
                    </div>
                    <span className="mt-2 inline-block rounded bg-info-soft px-1.5 py-0.5 font-mono text-[8px] font-medium tracking-wider text-info">{step.role}</span>
                    <p className="mt-2 text-[11px] leading-[1.65] text-muted-foreground">{step.body}</p>
                    <p className="mt-2.5 flex items-center gap-1.5 text-[10px] font-medium"><CheckCircle2 className="size-3 text-success" />{step.output}</p>
                  </div>
                </article>
              );
            })}
          </div>
          <div className="border-t bg-background p-5">
            <div className="mb-3 flex flex-col items-start gap-2">
              <div className="flex items-center gap-2">
                <Gauge className="size-3.5 text-muted-foreground" />
              <h4 className="text-[11px] font-semibold">Illustrative platform SLA targets</h4>
              </div>
              <p className="text-[10px] leading-4 text-muted-foreground">Example product targets only—not measurements from this prototype or a live platform.</p>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-lg border bg-card p-3">
                <Gauge className="size-3.5 text-info" />
                <p className="mt-2 font-mono text-[13px] font-semibold">≤650 ms</p>
                <p className="mt-1 text-[9px] leading-3 text-muted-foreground">p95 turnaround</p>
              </div>
              <div className="rounded-lg border bg-card p-3">
                <UsersRound className="size-3.5 text-success" />
                <p className="mt-2 font-mono text-[13px] font-semibold">≥95%</p>
                <p className="mt-1 text-[9px] leading-3 text-muted-foreground">regression catch rate</p>
              </div>
              <div className="rounded-lg border bg-card p-3">
                <CircleDollarSign className="size-3.5 text-warning" />
                <p className="mt-2 font-mono text-[13px] font-semibold">$0.018</p>
                <p className="mt-1 text-[9px] leading-3 text-muted-foreground">cost per eval run</p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
