import { useCallback, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";

import { AppHeader, type WorkspaceTab } from "@/components/voiceeval/AppHeader";
import { CheckpointGate } from "@/components/voiceeval/CheckpointGate";
import { EvalRuns } from "@/components/voiceeval/EvalRuns";
import { LiveSandbox } from "@/components/voiceeval/LiveSandbox";
import { TranscriptDrawer } from "@/components/voiceeval/TranscriptDrawer";
import type { EvalCase, ProbeReview } from "@/lib/eval-logic";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "VoiceEval Studio — Checkpoint release workbench" },
      { name: "description", content: "Gate voice AI checkpoints, inspect transcript-level regressions, curate failures, and score live speech samples in VoiceEval Studio." },
      { property: "og:title", content: "VoiceEval Studio — Checkpoint release workbench" },
      { property: "og:description", content: "A production-grade evaluation workspace for voice AI quality, latency, slice regressions, and live speech scoring." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("checkpoint");
  const [maxLatency, setMaxLatency] = useState(650);
  const [maxRegression, setMaxRegression] = useState(1.5);
  const [selectedCase, setSelectedCase] = useState<EvalCase | null>(null);
  const [queuedCases, setQueuedCases] = useState<Set<string>>(() => new Set());
  const [reviews, setReviews] = useState<Record<string, ProbeReview>>({});

  const closeDrawer = useCallback(() => setSelectedCase(null), []);
  const updateReview = useCallback((id: string, review: ProbeReview) => setReviews((current) => ({ ...current, [id]: review })), []);
  const toggleQueued = useCallback((id: string) => {
    setQueuedCases((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <AppHeader activeTab={activeTab} onTabChange={setActiveTab} queuedCases={queuedCases} onToggleQueued={toggleQueued} />
      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <div id="workspace-panel" role="tabpanel" aria-labelledby={`tab-${activeTab}`} tabIndex={0}>
          {activeTab === "checkpoint" && (
            <CheckpointGate
              maxLatency={maxLatency}
              maxRegression={maxRegression}
              onMaxLatencyChange={setMaxLatency}
              onMaxRegressionChange={setMaxRegression}
            />
          )}
          {activeTab === "runs" && <EvalRuns onInspect={setSelectedCase} reviews={reviews} />}
          {activeTab === "sandbox" && <LiveSandbox />}
        </div>
      </main>
      <footer className="mx-auto flex max-w-[1440px] flex-col gap-1 px-4 pb-6 pt-2 font-mono text-[9px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <span>VOICEEVAL STUDIO · CLIENT-SIDE EVALUATION WORKBENCH</span>
        <span>650 REPRESENTED FIXTURE SAMPLES · 12 EXAMPLE PROBES · SCHEMA V4</span>
      </footer>
      <TranscriptDrawer
        evalCase={selectedCase}
        isQueued={selectedCase ? queuedCases.has(selectedCase.id) : false}
        onToggleQueued={toggleQueued}
        review={selectedCase ? reviews[selectedCase.id] : undefined}
        onUpdateReview={updateReview}
        onClose={closeDrawer}
      />
    </div>
  );
}
