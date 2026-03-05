import { useMemo } from "react";
import { Activity } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { usePredictions } from "@/hooks/use-predictions";
import { motion } from "framer-motion";

export function ProbabilityCard({ className }: { className?: string }) {
  const { data: predictions, isLoading } = usePredictions();

  const latest = useMemo(() => {
    if (!predictions || predictions.length === 0) return null;
    return predictions.reduce((prev, current) => 
      (new Date(prev.timestamp) > new Date(current.timestamp) ? prev : current)
    );
  }, [predictions]);

  if (isLoading) {
    return (
      <Card className={`glass-card flex items-center justify-center min-h-[300px] ${className}`}>
        <Activity className="w-8 h-8 text-primary animate-pulse" />
      </Card>
    );
  }

  if (!latest) {
    return (
      <Card className={`glass-card flex flex-col items-center justify-center min-h-[300px] ${className}`}>
        <Activity className="w-12 h-12 text-muted-foreground mb-4 opacity-50" />
        <p className="text-muted-foreground font-mono">NO DATA STREAM DETECTED</p>
      </Card>
    );
  }

  const bigPercent = Math.round(latest.probBig * 100);
  const smallPercent = Math.round(latest.probSmall * 100);

  return (
    <Card className={`glass-card relative overflow-hidden ${className}`}>
      {/* Decorative background grid */}
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none" 
           style={{ backgroundImage: 'linear-gradient(to right, #00ffff 1px, transparent 1px), linear-gradient(to bottom, #00ffff 1px, transparent 1px)', backgroundSize: '20px 20px' }} />
      
      <CardHeader>
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="flex items-center gap-2 font-display text-xl tracking-tight">
              <Activity className="w-5 h-5 text-primary" />
              Probability Matrix
            </CardTitle>
            <CardDescription>Live telemetry for latest sequence</CardDescription>
          </div>
          <div className="text-right">
            <span className="text-xs text-muted-foreground uppercase font-semibold tracking-wider block">Target</span>
            <span className={`text-2xl font-mono font-bold text-glow ${latest.predictionLabel === 'BIG' ? 'text-emerald-400' : 'text-rose-400'}`}>
              {latest.predictionLabel}
            </span>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-6">
        <div className="space-y-8">
          
          {/* BIG Bar */}
          <div className="space-y-2">
            <div className="flex justify-between items-end">
              <span className="font-display text-emerald-400 tracking-wide font-bold">BIG</span>
              <span className="font-mono text-2xl text-emerald-400">{bigPercent}%</span>
            </div>
            <div className="h-4 w-full bg-background rounded-full overflow-hidden border border-border/50">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${bigPercent}%` }}
                transition={{ duration: 1, ease: "easeOut" }}
                className="h-full bg-emerald-500/80 shadow-[0_0_10px_rgba(16,185,129,0.5)]"
              />
            </div>
          </div>

          {/* SMALL Bar */}
          <div className="space-y-2">
            <div className="flex justify-between items-end">
              <span className="font-display text-rose-400 tracking-wide font-bold">SMALL</span>
              <span className="font-mono text-2xl text-rose-400">{smallPercent}%</span>
            </div>
            <div className="h-4 w-full bg-background rounded-full overflow-hidden border border-border/50">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${smallPercent}%` }}
                transition={{ duration: 1, ease: "easeOut", delay: 0.2 }}
                className="h-full bg-rose-500/80 shadow-[0_0_10px_rgba(244,63,94,0.5)]"
              />
            </div>
          </div>

          {/* Meta details */}
          <div className="grid grid-cols-2 gap-4 pt-4 border-t border-border/50">
            <div>
              <p className="text-xs text-muted-foreground uppercase font-semibold tracking-wider">Confidence Score</p>
              <p className="font-mono text-lg text-foreground">{(latest.confidence * 100).toFixed(1)}%</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase font-semibold tracking-wider">Input Vector</p>
              <p className="font-mono text-lg text-foreground">B: {latest.lastNumBottom} {latest.predictedNumTop !== null ? `→ T: ${latest.predictedNumTop}` : ''}</p>
            </div>
          </div>

        </div>
      </CardContent>
    </Card>
  );
}
