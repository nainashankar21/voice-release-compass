# VoiceEval Studio

VoiceEval Studio is a client-side evaluation and checkpoint release workbench prototype for voice AI models and conversational agents. It demonstrates three connected workflows:

1. **Checkpoint Gate & Slice Summary** — compare illustrative candidate and baseline metrics across four evaluation slices, adjust a two-rule demo release policy, and inspect the reasons for a pass or block. Candidate and baseline are static labels, not live model selectors.
2. **Eval Runs & Transcript Diff Inspector** — search and filter 12 detailed example probes, inspect ground truth/baseline/candidate transcripts, review word-level diffs, compare per-probe WER, and toggle examples in a local simulated curation queue.
3. **Live Mic Sandbox & PM Evals Lens** — evaluate browser speech-recognition output against a reference prompt where supported, or run a preset simulated example. This is not an evaluation of the selected candidate checkpoint or David AI model.

## Development

Requires Bun (the repository includes a Bun lockfile).

```sh
git clone <this-repository-url>
cd <repository-name>
bun install
bun run dev
```

Useful commands:

- `bun run lint` — ESLint
- `bun run typecheck` — TypeScript validation
- `bun run test` — Vitest suite
- `bun run build` — production build (set `VERCEL=1` to exercise the Vercel Nitro preset)


This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/eb30a5c4-0795-4eb9-94d8-4df77f9de22c).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```


## Prototype scope and data disclosures

This repository is a client-side product prototype. Its checkpoint comparisons, aggregate KPI cards, slice summaries, 650 represented sample counts, and 12 detailed probes are illustrative local fixtures; they are not the output of live model evaluations or a connected evaluation dataset. Per-probe baseline and candidate WER are calculated from the exact ground-truth and transcript strings shown in the inspector, using the shared normalized word-tokenization logic. The transcript diff uses the same normalization, so case and punctuation-only differences are not scored as word errors. The sample-weighted slice WER summary is calculated separately from the displayed slice WER values and represented sample counts. It is a slice-weighted estimate, not exact corpus-level WER, because per-utterance reference-word totals are not available. Turn-taking, diarization, and p95 TTFA KPI values remain separately authored illustrative fixtures. No statistical confidence intervals are calculated.

The Live Sandbox has two distinct paths:

- **Browser Speech Recognition Probe:** uses the browser's Web Speech Recognition API where supported and calculates WER in the page against a selected reference prompt. This evaluates browser recognition output, not the selected candidate checkpoint or David AI model. Audio processing and transmission depend on browser/platform implementation and settings; the prototype cannot guarantee that audio remains on-device.
- **Simulated Voice Sample:** displays a preset transcript and fixture latency. It does not capture or process speech.

The transcript inspector's waveform and playback timer are illustrative only; no audio recording is attached or played. Per-probe latency values are fixture sums of VAD endpointing and inference, not percentile measurements; p95 TTFA is a separate checkpoint-level fixture metric. Ground-truth transcripts are reference text fixtures, not independently verified production evaluation records. The curation queue is local UI state and does not create a dataset, submit examples for human review, or trigger model training. The platform SLA values are example targets, not measured service performance. The release gate reports whether the illustrative demo policy passes; it is not a live model-promotion decision. The run identifier, dataset label, policy label, and represented sample counts are illustrative metadata, not a reproducible backend evaluation record. Release-policy slider changes are temporary browser state and reset on refresh.
