import { useRef, useState } from "react";
import { AudioWaveform, Database, GitCompareArrows, ListChecks, Mic2 } from "lucide-react";

import { BASELINE, CANDIDATE, evalCases } from "@/data/eval-data";

export type WorkspaceTab = "checkpoint" | "runs" | "sandbox";

interface AppHeaderProps {
  activeTab: WorkspaceTab;
  onTabChange: (tab: WorkspaceTab) => void;
  queuedCases: Set<string>;\n  onToggleQueued: (id: string) => void;
}

const tabs = [
  { id: "checkpoint" as const, label: "Checkpoint Gate & Slice Summary", shortLabel: "Checkpoint Gate", icon: GitCompareArrows },
  { id: "runs" as const, label: "Eval Runs & Transcript Diff Inspector", shortLabel: "Eval Runs", icon: ListChecks },
  { id: "sandbox" as const, label: "Live Mic Sandbox & PM Evals Lens", shortLabel: "Live Sandbox", icon: Mic2 },
];

export function AppHeader({ activeTab, onTabChange, queuedCases, onToggleQueued }: AppHeaderProps) {
  const [queueOpen, setQueueOpen] = useState(false);
  const queuedItems = evalCases.filter((item) => queuedCases.has(item.id));
  const tabRefs = useRef<Partial<Record<WorkspaceTab, HTMLButtonElement>>>({});

  return (
    <header className="sticky top-0 z-30 border-b bg-card/95 backdrop-blur-md">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="flex min-h-16 flex-wrap items-center gap-3 py-3 lg:flex-nowrap lg:py-0">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <AudioWaveform className="size-5" strokeWidth={1.8} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-[15px] font-semibold tracking-[-0.01em]">VoiceEval Studio</h1>
                <span className="hidden rounded border bg-secondary px-1.5 py-0.5 font-mono text-[9px] font-medium tracking-wide text-muted-foreground sm:inline">EVAL WORKBENCH</span>
              </div>
              <p className="hidden text-[11px] text-muted-foreground sm:block">Checkpoint intelligence for conversational AI</p>
            </div>
          </div>

          <div className="order-3 flex w-full items-center gap-2 pb-1 sm:order-none sm:w-auto sm:pb-0">
            <div role="group" aria-label="Candidate checkpoint" className="flex min-w-0 flex-1 items-center gap-2 rounded-md border bg-background px-2.5 py-1.5 sm:flex-none">
              <span className="hidden font-mono text-[9px] font-medium tracking-wider text-muted-foreground md:inline">CANDIDATE</span>
              <span className="min-w-0 flex-1 font-mono text-[11px] font-medium sm:w-[92px]">{CANDIDATE}</span>
            </div>
            <GitCompareArrows className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
            <div role="group" aria-label="Baseline checkpoint" className="flex min-w-0 flex-1 items-center gap-2 rounded-md border bg-background px-2.5 py-1.5 sm:flex-none">
              <span className="hidden font-mono text-[9px] font-medium tracking-wider text-muted-foreground md:inline">BASELINE</span>
              <span className="min-w-0 flex-1 font-mono text-[11px] font-medium sm:w-[92px]">{BASELINE}</span>
            </div>
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setQueueOpen((open) => !open)}
              aria-expanded={queueOpen}
              aria-controls="simulated-queue-panel"
              className="focus-ring flex items-center gap-2 rounded-md border bg-background px-2.5 py-2 hover:bg-secondary"
              title="Open simulated queue; local prototype state only"
            >
              <Database className="size-3.5 shrink-0 text-info" strokeWidth={1.8} aria-hidden="true" />
              <span className="text-[11px] text-muted-foreground">Simulated Queue</span>
              <span className="font-mono text-[11px] font-semibold" data-testid="curation-count">{queuedCases.size}</span>
            </button>
            {queueOpen && (
              <div id="simulated-queue-panel" className="absolute right-0 top-full z-50 mt-2 w-[min(360px,calc(100vw-2rem))] rounded-lg border bg-card p-3 shadow-xl" role="region" aria-label="Simulated queue contents">
                <div className="mb-2 flex items-center justify-between gap-3">
                  <h2 className="text-[12px] font-semibold">Simulated Queue <span className="font-mono text-muted-foreground">({queuedItems.length})</span></h2>
                  <button type="button" onClick={() => setQueueOpen(false)} className="focus-ring rounded px-2 py-1 text-[10px] text-muted-foreground hover:text-foreground">Close</button>
                </div>
                <p className="mb-3 text-[10px] leading-4 text-muted-foreground">Local prototype state only. These probes are not submitted to a real dataset or training pipeline.</p>
                {queuedItems.length === 0 ? (
                  <p className="rounded-md border border-dashed p-4 text-center text-[11px] text-muted-foreground">No probes queued yet. Open a probe in Eval Runs and choose “Add to simulated curation queue.”</p>
                ) : (
                  <ul className="max-h-72 space-y-2 overflow-y-auto">
                    {queuedItems.map((item) => (
                      <li key={item.id} className="flex items-start gap-2 rounded-md border bg-background p-2.5">
                        <div className="min-w-0 flex-1">
                          <p className="font-mono text-[9px] text-info">{item.id}</p>
                          <p className="text-[11px] font-medium">{item.title}</p>
                          <p className="mt-1 text-[9px] text-muted-foreground">{item.slice} · Candidate WER {item.candidateWer.toFixed(1)}%</p>
                        </div>
                        <button type="button" onClick={() => onToggleQueued(item.id)} className="focus-ring shrink-0 rounded border px-2 py-1 text-[9px] text-muted-foreground hover:text-destructive">Remove</button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>

        <nav aria-label="Evaluation workspace" className="flex gap-6 overflow-x-auto" role="tablist">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                id={`tab-${tab.id}`}
                ref={(node) => { if (node) tabRefs.current[tab.id] = node; else delete tabRefs.current[tab.id]; }}
                role="tab"
                aria-selected={active}
                aria-controls="workspace-panel"
                tabIndex={active ? 0 : -1}
                onClick={() => onTabChange(tab.id)}
                onKeyDown={(event) => {
                  const currentIndex = tabs.findIndex((item) => item.id === tab.id);
                  let nextIndex = currentIndex;
                  if (event.key === "ArrowRight") nextIndex = (currentIndex + 1) % tabs.length;
                  else if (event.key === "ArrowLeft") nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
                  else if (event.key === "Home") nextIndex = 0;
                  else if (event.key === "End") nextIndex = tabs.length - 1;
                  else return;
                  event.preventDefault();
                  const nextTab = tabs[nextIndex]!;
                  onTabChange(nextTab.id);
                  tabRefs.current[nextTab.id]?.focus();
                }}
                className={`focus-ring relative flex shrink-0 items-center gap-2 pb-3 pt-1 text-[12px] font-medium transition-colors ${active ? "text-foreground" : "text-muted-foreground hover:text-foreground"}`}
              >
                <Icon className="size-3.5" strokeWidth={1.8} aria-hidden="true" />
                <span className="hidden xl:inline">{tab.label}</span>
                <span className="xl:hidden">{tab.shortLabel}</span>
                {active && <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-t bg-info" aria-hidden="true" />}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
