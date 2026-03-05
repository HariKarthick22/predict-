import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Cpu, Zap } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useTriggerPrediction } from "@/hooks/use-predictions";

const formSchema = z.object({
  lastNumBottom: z.coerce.number().min(0, "Must be 0-9").max(9, "Must be 0-9"),
});

export function TriggerCard() {
  const { mutate: triggerPrediction, isPending } = useTriggerPrediction();
  const [isHovered, setIsHovered] = useState(false);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      lastNumBottom: 0,
    },
  });

  function onSubmit(values: z.infer<typeof formSchema>) {
    triggerPrediction(values, {
      onSuccess: () => {
        form.reset();
      }
    });
  }

  return (
    <Card className="glass-card overflow-hidden relative group">
      <div className="absolute top-0 right-0 -mt-4 -mr-4 w-24 h-24 bg-primary/10 rounded-full blur-2xl group-hover:bg-primary/20 transition-all duration-500" />
      
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-display text-xl tracking-tight">
          <Cpu className="w-5 h-5 text-primary" />
          Neural Engine
        </CardTitle>
        <CardDescription>Enter sequence data to trigger prediction matrix</CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="lastNumBottom"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-muted-foreground uppercase text-xs tracking-wider font-semibold">
                    Last Bottom Number
                  </FormLabel>
                  <FormControl>
                    <Input 
                      type="number" 
                      className="text-4xl h-16 font-mono text-center bg-background/50 border-primary/20 focus-visible:ring-primary/50 focus-visible:border-primary transition-all duration-300" 
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button 
              type="submit" 
              disabled={isPending}
              className="w-full h-12 text-lg font-display font-semibold bg-primary hover:bg-primary/90 text-primary-foreground shadow-[0_0_15px_rgba(0,255,255,0.2)] hover:shadow-[0_0_25px_rgba(0,255,255,0.4)] transition-all duration-300 relative overflow-hidden"
              onMouseEnter={() => setIsHovered(true)}
              onMouseLeave={() => setIsHovered(false)}
            >
              <span className={`absolute inset-0 flex items-center justify-center transition-transform duration-300 ${isPending ? 'opacity-100' : 'opacity-0 scale-50'}`}>
                <Zap className="w-6 h-6 animate-pulse" />
              </span>
              <span className={`transition-all duration-300 flex items-center gap-2 ${isPending ? 'opacity-0 scale-150' : 'opacity-100'}`}>
                <Zap className={`w-5 h-5 ${isHovered ? 'animate-bounce' : ''}`} />
                INITIALIZE
              </span>
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
