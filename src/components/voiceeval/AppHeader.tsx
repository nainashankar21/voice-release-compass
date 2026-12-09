import { useRef } from "react";
import { AudioWaveform, Database, GitCompareArrows, ListChecks, Mic2 } from "lucide-react";

import { BASELINE, CANDIDATE } from "@/data/eval-data";

export type WorkspaceTab = "checkpoint" | "runs" | "sandbox";

interface AppHeaderProps {
  activeTab: WorkspaceTab;
  onTabChange: (tab: WorkspaceTab) => void;
  queuedCount: number;
}

const tabs = [
  { id: "checkpoint" as const, label: "Checkpoint Gate & Slice Summary", shortLabel: "Checkpoint Gate", icon: GitCompareArrows },
  { id: "runs" as const, label: "Eval Runs & Transcript Diff Inspector", shortLabel: "Eval Runs", icon: ListChecks },
  { id: "sandbox" as const, label: "Live Mic Sandbox & PM Evals Lens", shortLabel: "Live Sandbox", icon: Mic2 },
];

export function AppHeader({ activeTab, onTabChange, queuedCount }: AppHeaderProps) {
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

          <div className="flex items-center gap-2 rounded-md border bg-background px-2.5 py-2" title="Simulated curation queue count; local prototype state only">
            <Database className="size-3.5 text-info" strokeWidth={1.8} aria-hidden="true" />
            <span className="hidden text-[11px] text-muted-foreground xl:inline">Simulated Curation</span>
            <span className="font-mono text-[11px] font-semibold" data-testid="curation-count">{queuedCount}</span>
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
