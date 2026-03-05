import { Terminal } from "lucide-react";
import { TriggerCard } from "@/components/predictions/trigger-card";
import { ProbabilityCard } from "@/components/predictions/probability-card";
import { WeightsCard } from "@/components/weights/weights-card";
import { HistoryTable } from "@/components/predictions/history-table";

export default function Dashboard() {
  return (
    <div className="min-h-screen pb-12">
      {/* Header */}
      <header className="border-b border-border/50 bg-card/30 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center border border-primary/20 box-glow">
              <Terminal className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h1 className="font-display font-bold text-xl tracking-tight text-glow">AEIE // Core</h1>
              <p className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest leading-none">
                Adaptive Exchange Intelligence
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
            </span>
            <span className="font-mono text-xs text-muted-foreground hidden sm:inline-block">SYSTEM ONLINE</span>
          </div>
        </div>
      </header>

      {/* Main Content Grid */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 space-y-6">
        
        {/* Top Row: Input & Analytics */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <TriggerCard />
          <ProbabilityCard className="lg:col-span-2" />
        </div>
        
        {/* Bottom Row: Weights & History */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <WeightsCard />
          <HistoryTable className="lg:col-span-2" />
        </div>

      </main>
    </div>
  );
}
