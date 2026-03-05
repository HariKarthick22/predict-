import { Brain, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useWeights } from "@/hooks/use-weights";
import { ResponsiveContainer, Radar, RadarChart, PolarGrid, PolarAngleAxis, Tooltip } from "recharts";

export function WeightsCard({ className }: { className?: string }) {
  const { data: weights, isLoading } = useWeights();

  const chartData = weights ? [
    { subject: 'Rule', A: weights.wRule, fullMark: 1 },
    { subject: 'Size', A: weights.wSizeTransition, fullMark: 1 },
    { subject: 'Digit', A: weights.wDigitTransition, fullMark: 1 },
    { subject: 'Bias', A: weights.wGlobalBias, fullMark: 1 },
  ] : [];

  return (
    <Card className={`glass-card flex flex-col ${className}`}>
      <CardHeader className="pb-2">
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="flex items-center gap-2 font-display text-xl tracking-tight">
              <Brain className="w-5 h-5 text-accent" />
              RL Engine State
            </CardTitle>
            <CardDescription>Adaptive intelligence weights</CardDescription>
          </div>
          {weights && (
            <div className="text-right">
              <span className="text-[10px] text-muted-foreground uppercase font-semibold tracking-wider block">Learning Rate</span>
              <span className="text-sm font-mono text-accent flex items-center gap-1">
                <TrendingUp className="w-3 h-3" />
                {weights.learningRate.toFixed(4)}
              </span>
            </div>
          )}
        </div>
      </CardHeader>
      
      <CardContent className="flex-1 min-h-[250px] relative">
        {isLoading ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-16 h-16 border-4 border-accent border-t-transparent rounded-full animate-spin opacity-50" />
          </div>
        ) : !weights ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-muted-foreground">
            <Brain className="w-8 h-8 mb-2 opacity-50" />
            <span className="font-mono text-xs">OFFLINE</span>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart cx="50%" cy="50%" outerRadius="70%" data={chartData}>
              <PolarGrid stroke="hsl(var(--border))" />
              <PolarAngleAxis 
                dataKey="subject" 
                tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12, fontFamily: "var(--font-mono)" }} 
              />
              <Tooltip 
                contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', fontFamily: 'var(--font-mono)' }}
                itemStyle={{ color: 'hsl(var(--accent))' }}
              />
              <Radar
                name="Weights"
                dataKey="A"
                stroke="hsl(var(--accent))"
                fill="hsl(var(--accent))"
                fillOpacity={0.3}
              />
            </RadarChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}
