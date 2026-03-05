import { useState } from "react";
import { format } from "date-fns";
import { History, CheckCircle2, XCircle, Clock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { usePredictions, useResolvePrediction } from "@/hooks/use-predictions";
import type { Prediction } from "@shared/schema";

const resolveSchema = z.object({
  actualResult: z.enum(["BIG", "SMALL"]),
  actualTopNum: z.coerce.number().min(0).max(9).optional().or(z.literal("").transform(() => undefined)),
});

export function HistoryTable({ className }: { className?: string }) {
  const { data: predictions, isLoading } = usePredictions();
  const { mutate: resolvePrediction, isPending: isResolving } = useResolvePrediction();
  
  const [resolvingItem, setResolvingItem] = useState<Prediction | null>(null);

  const form = useForm<z.infer<typeof resolveSchema>>({
    resolver: zodResolver(resolveSchema),
    defaultValues: {
      actualResult: "BIG",
      actualTopNum: undefined,
    },
  });

  const handleResolveOpen = (item: Prediction) => {
    setResolvingItem(item);
    form.reset({
      actualResult: item.predictionLabel as "BIG" | "SMALL",
      actualTopNum: undefined,
    });
  };

  const onSubmit = (values: z.infer<typeof resolveSchema>) => {
    if (!resolvingItem) return;
    resolvePrediction(
      { id: resolvingItem.id, data: values },
      { onSuccess: () => setResolvingItem(null) }
    );
  };

  const renderBadge = (label: string | null) => {
    if (!label) return <Badge variant="outline" className="text-muted-foreground"><Clock className="w-3 h-3 mr-1"/> Pending</Badge>;
    if (label === 'BIG') return <Badge className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20">BIG</Badge>;
    if (label === 'SMALL') return <Badge className="bg-rose-500/10 text-rose-400 border-rose-500/20 hover:bg-rose-500/20">SMALL</Badge>;
    return <Badge variant="outline">{label}</Badge>;
  };

  return (
    <>
      <Card className={`glass-card flex flex-col ${className}`}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 font-display text-xl tracking-tight">
            <History className="w-5 h-5 text-muted-foreground" />
            Sequence History
          </CardTitle>
          <CardDescription>Past predictions and resolution logs</CardDescription>
        </CardHeader>
        <CardContent className="flex-1 overflow-auto">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : !predictions || predictions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
              <History className="w-12 h-12 mb-4 opacity-20" />
              <p className="font-mono text-sm">NO RECORDS FOUND</p>
            </div>
          ) : (
            <div className="rounded-md border border-border/50">
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead className="font-mono text-xs">TIME</TableHead>
                    <TableHead className="font-mono text-xs">IN</TableHead>
                    <TableHead className="font-mono text-xs">PREDICTION</TableHead>
                    <TableHead className="font-mono text-xs">CONF</TableHead>
                    <TableHead className="font-mono text-xs">ACTUAL</TableHead>
                    <TableHead className="font-mono text-xs">REWARD</TableHead>
                    <TableHead className="text-right font-mono text-xs">ACTION</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {predictions.slice().sort((a,b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()).map((p) => (
                    <TableRow key={p.id} className="group hover:bg-muted/20">
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {format(new Date(p.timestamp), 'HH:mm:ss')}
                      </TableCell>
                      <TableCell className="font-mono">{p.lastNumBottom}</TableCell>
                      <TableCell>{renderBadge(p.predictionLabel)}</TableCell>
                      <TableCell className="font-mono text-xs">{(p.confidence * 100).toFixed(0)}%</TableCell>
                      <TableCell>{renderBadge(p.actualResult)}</TableCell>
                      <TableCell>
                        {p.reward !== null ? (
                          <span className={`font-mono text-xs flex items-center gap-1 ${p.reward > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                            {p.reward > 0 ? '+' : ''}{p.reward.toFixed(2)}
                            {p.reward > 0 ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        {!p.actualResult && (
                          <Button 
                            variant="outline" 
                            size="sm" 
                            className="font-mono text-xs h-7 border-primary/20 text-primary hover:bg-primary/10 hover:text-primary"
                            onClick={() => handleResolveOpen(p)}
                          >
                            RESOLVE
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!resolvingItem} onOpenChange={(open) => !open && setResolvingItem(null)}>
        <DialogContent className="sm:max-w-[425px] border-border bg-card/95 backdrop-blur-xl">
          <DialogHeader>
            <DialogTitle className="font-display tracking-tight text-primary flex items-center gap-2">
              <Clock className="w-5 h-5" />
              Resolve Sequence #{resolvingItem?.id}
            </DialogTitle>
            <DialogDescription>
              Input the actual outcome to update RL network weights.
            </DialogDescription>
          </DialogHeader>
          
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 pt-4">
              <FormField
                control={form.control}
                name="actualResult"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-mono text-xs">ACTUAL RESULT</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger className="font-mono bg-background">
                          <SelectValue placeholder="Select outcome" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="BIG" className="font-mono text-emerald-400">BIG</SelectItem>
                        <SelectItem value="SMALL" className="font-mono text-rose-400">SMALL</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="actualTopNum"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-mono text-xs">ACTUAL TOP NUMBER (Optional)</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="0-9" className="font-mono bg-background" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex justify-end gap-3 pt-4 border-t border-border/50">
                <Button type="button" variant="ghost" onClick={() => setResolvingItem(null)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isResolving} className="bg-primary text-primary-foreground hover:bg-primary/90 font-display font-semibold shadow-[0_0_10px_rgba(0,255,255,0.2)]">
                  {isResolving ? "UPDATING..." : "COMMIT TO NETWORK"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </>
  );
}
