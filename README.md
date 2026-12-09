# VoiceEval Studio

**Live prototype:** https://voice-model-eval.vercel.app  
**Source code:** https://github.com/nainashankar21/voice-release-compass

VoiceEval Studio is a product prototype for evaluating voice AI systems and making evidence-aware checkpoint release decisions. It brings together a release gate, slice-level evaluation review, transcript inspection, and a browser-based voice probe in one workbench.

The artifact is designed to demonstrate product thinking around voice-model quality, evaluation workflows, regression detection, human review, and release governance. It is a front-end simulation using illustrative fixtures—not a production evaluation service and not connected to David AI or another live model provider.

## Explore the prototype

### 1. Checkpoint Gate
Compare an illustrative candidate checkpoint (`v2.4-rc2`) with a production baseline (`v2.3-prod`). Review four evaluation slices, adjust the demo regression thresholds for p95 time to first audio (TTFA) and slice word error rate (WER), and see why the release policy passes or blocks. Candidate and baseline names are fixed labels, not live model selectors.

### 2. Eval Runs and transcript inspection
Explore 12 detailed example probes. Search, filter, and sort cases by WER regression, candidate WER, probe duration, or candidate probe latency. Open a probe to compare ground truth, baseline, and candidate transcripts, inspect normalized word alignment while retaining the original transcript text, and review the illustrative timing visualization.

The failure-review fields support a lightweight local workflow: categorize a failure, set its review status, optionally assign an owner, add a note, and choose a disposition. The **Simulated Queue** control in the app header opens the current curation queue and lets you remove queued probes.

### 3. Live Mic Sandbox
Where supported, use browser speech recognition to compare recognized text with a selected reference prompt. Interim recognition is marked provisional. If the browser stops without final output, the last transcript and score remain visible as incomplete—not silently discarded or mislabeled as final. Final WER is shown only when finalized recognition output is received. A separate simulated voice sample uses a preset transcript and fixture latency without capturing speech.

This sandbox evaluates browser recognition output. It does **not** send audio to or evaluate the candidate checkpoint or a David AI model.

### 4. PM Evals Lens
Use the product-oriented evaluation view to connect quality signals, release considerations, and example service-level targets. This section is explicitly a proposed, illustrative operating model: scorecards, curation batches, training feedback, and release contracts are product concepts, not implemented integrations. The displayed SLA values are illustrative targets, not measured service performance.

## How to interpret the data

Transparency about what is—and is not—measured is part of the prototype.

- **Local fixtures, not live evaluation results.** Checkpoint comparisons, aggregate KPI cards, slice summaries, the 650 represented sample counts, the 12 detailed probes, run identifiers, dataset labels, and policy labels are illustrative data bundled with the client. The 12 probes are examples; they are not 650 individually inspectable or live-evaluated records.
- **WER calculations.** Per-probe baseline and candidate WER are calculated from the exact ground-truth and transcript strings shown in the inspector, using shared normalized word-tokenization logic. The transcript diff uses the same normalization for alignment but displays original casing and punctuation. Normalization uses NFKC, case folding, and lightweight tokenization that preserves internal hyphens, decimal/grouping separators, apostrophes, and email/domain punctuation. It is not a locale-aware production tokenizer; numeric and identifier strings are not converted into equivalent values (for example, `38.6` remains distinct from `38`).
- **Aggregate WER.** The sample-weighted slice WER summary is an estimate calculated from the displayed slice WER values and represented sample counts. It is not exact corpus-level WER because per-utterance reference-word totals are not available. Exact corpus WER requires total substitutions, deletions, and insertions divided by the total number of reference words.
- **Latency metrics.** Per-probe latency values are fixture sums of VAD endpointing and inference, not percentile measurements. p95 TTFA is a separate, authored checkpoint-level fixture metric. No statistical confidence intervals are calculated.
- **Voice and audio behavior.** Browser recognition uses the browser's Web Speech Recognition API where available. Audio processing and transmission depend on browser, platform, and settings; the prototype cannot guarantee that audio remains on-device. The simulated sample uses a preset transcript and does not capture or process speech.
- **Illustrative playback.** The transcript inspector's waveform and playback timer are visual aids only; no audio recording is attached or played.
- **Local-only review state.** The curation queue and failure-review fields (category, status, optional owner, reviewer note, and disposition) are in-memory browser state for the current page session. They do not persist to a backend, assign a real reviewer, create a dataset, submit examples for human review, or trigger model training. Refreshing the page resets this state.
- **Demo release policy.** The release gate reports whether the illustrative policy passes. It does not make a live model-promotion decision. Threshold slider changes are temporary browser state and reset on refresh.

## Technology

- React 19 and TypeScript
- Vite 8 and TanStack Start / TanStack Router
- Tailwind CSS 4, Radix UI components, and Lucide icons
- Vitest and Testing Library for automated tests
- Bun for dependency installation and local development

The repository includes local fixture data and browser-side evaluation logic. There is no application backend or live model-evaluation integration.

## Run locally

Requires Bun.

```sh
git clone https://github.com/nainashankar21/voice-release-compass.git
cd voice-release-compass
bun install
bun run dev
```

Useful commands:

| Command | Purpose |
| --- | --- |
| `bun run dev` | Start the local development server |
| `bun run lint` | Run ESLint |
| `bun run typecheck` | Run TypeScript validation |
| `bun run test` | Run the Vitest test suite |
| `bun run build` | Create a production build |

## Repository and deployment

- The default development branch is `main`.
- The live prototype is deployed on Vercel at https://voice-model-eval.vercel.app.
- GitHub Actions runs the repository's validation workflow for code changes, including linting, type checking, tests, and a Vercel-oriented production build.
- The live site is a deployed instance of this prototype; its illustrative data and local-only state limitations described above also apply there.

---

This is an exploratory product artifact intended to make voice evaluation and release-workflow decisions tangible. It should be read as a demonstration of workflow design and product judgment, not as a claim of production model performance or an integrated evaluation platform.
