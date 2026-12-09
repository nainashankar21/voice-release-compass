# Voice Release Compass

Build a polished, production-grade single-page React + TypeScript + Tailwind application called VoiceEval Studio — an evaluation and checkpoint release workbench for frontier voice AI models and conversational agents.

Use a crisp, high-craft technical aesthetic (clean light mode #FAFAFA background, white cards with subtle #E4E4E7 borders, #09090B primary text, indigo/emerald/rose status badges, and JetBrains Mono / monospace font for all metrics, latencies, and diffs).

Include a top header with the title VoiceEval Studio, a model selector dropdown showing v2.4-rc2 (Candidate) vs. v2.3-prod (Baseline), and 3 clean navigation tabs:

1. Checkpoint Gate & Slice Summary (Default Active Tab):
Dynamic Release Gate Banner: Interactive sliders for Max p95 Latency (ms) (default 650ms) and Max Slice WER Regression (%) (default 1.5%). Dynamically calculate and display either PASS — Ready for Production (emerald) or BLOCKED — Regression Detected (rose) with the exact failing rules listed.*
4 KPI Delta Cards: Overall WER (6.8% vs 7.4%, -0.6% improved), Turn-Taking & Barge-In Recovery (91.4% vs 85.8%, +5.6% improved), Diarization Error Rate (4.8% vs 5.1%, -0.3% improved), and p95 Time-to-First-Audio (610ms vs 540ms, +70ms slower).*
Slice Breakdown Table: Compare Baseline vs. Candidate across 4 realistic voice-eval slices (Conversational Dynamics & Barge-In, Multilingual & Code-Switching, Alphanumerics & Domain Entities, Noisy Acoustic Environments) with sample counts, WER delta, p95 latency, and status badges.*
2. Eval Runs & Transcript Diff Inspector:
Filterable table (filter by All, Regressions Only, or by Slice) pre-populated with 12 realistic voice test cases (including actual realistic transcripts with mid-sentence hesitations like 'Wait—actually switch that to Tuesday', Hindi/Spanish-English code-switching, alphanumeric order IDs like 'ORD-8849-X', and overlapping barge-in speech).*
Clicking any row opens a right-hand Inspection Drawer showing: an interactive visual waveform bar with simulated playback timer, Ground Truth, Baseline (v2.3-prod), and Candidate (v2.4-rc2) transcripts with color-coded inline word diffs (red strikethrough for deletions, green highlight for insertions, amber for substitutions), latency breakdown (VAD Endpointing ms + ASR/LLM Inference ms), and a working 'Flag for Training Curation' toggle button that increments a 'Queued for Curation' counter in the header.*
3. Live Mic Sandbox & PM Evals Lens:
Left Column — Live Browser Eval Runner: Let the user pick from 3 tricky reference prompts (containing pauses, numbers, and homophones), click 'Record Live Mic' (using browser webkitSpeechRecognition with a 'Run Simulated Voice Sample' fallback button so it works even without a mic), and compute real-time Word Error Rate (WER) and Turnaround Latency (ms) against the reference prompt.*
Right Column — PM Evals Architecture Notes: A clean 4-step card breakdown showing how Research, Forward-Deployed Engineering, and Product use this workflow: (1) Development & Checkpoint Evals, (2) Slice Regression Triage, (3) Curated Dataset Loop, and (4) Platform SLAs (p95 turnaround time, regression catch rate, cost per eval run).*
Ensure all 12 test cases, sliders, filters, drawer inspection, and live WER calculations work completely client-side with rich, realistic data and zero placeholder text.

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
