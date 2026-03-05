import { useQuery } from "@tanstack/react-query";
import { api } from "@shared/routes";

export function useWeights() {
  return useQuery({
    queryKey: [api.weights.get.path],
    queryFn: async () => {
      const res = await fetch(api.weights.get.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch system weights");
      return api.weights.get.responses[200].parse(await res.json());
    },
  });
}
