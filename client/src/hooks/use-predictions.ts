import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl, type TriggerPredictionInput, type ResolvePredictionInput } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";

export function usePredictions() {
  return useQuery({
    queryKey: [api.predictions.list.path],
    queryFn: async () => {
      const res = await fetch(api.predictions.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch predictions");
      return api.predictions.list.responses[200].parse(await res.json());
    },
  });
}

export function useTriggerPrediction() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: TriggerPredictionInput) => {
      const res = await fetch(api.predictions.trigger.path, {
        method: api.predictions.trigger.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || "Failed to trigger prediction");
      }
      return api.predictions.trigger.responses[200].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.predictions.list.path] });
      toast({
        title: "Prediction Generated",
        description: "The AI engine has computed the new probability matrix.",
      });
    },
    onError: (error) => {
      toast({
        title: "Generation Failed",
        description: error.message,
        variant: "destructive",
      });
    }
  });
}

export function useResolvePrediction() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, data }: { id: number; data: ResolvePredictionInput }) => {
      const url = buildUrl(api.predictions.resolve.path, { id });
      const res = await fetch(url, {
        method: api.predictions.resolve.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || "Failed to resolve prediction");
      }
      return api.predictions.resolve.responses[200].parse(await res.json());
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [api.predictions.list.path] });
      // Also invalidate weights as resolving updates the RL engine
      queryClient.invalidateQueries({ queryKey: [api.weights.get.path] });
      
      toast({
        title: "Resolution Confirmed",
        description: `Prediction recorded as ${data.isCorrect ? 'Correct' : 'Incorrect'}. RL weights updated.`,
        variant: data.isCorrect ? "default" : "destructive",
      });
    },
    onError: (error) => {
      toast({
        title: "Resolution Failed",
        description: error.message,
        variant: "destructive",
      });
    }
  });
}
