import { z } from 'zod';
import { predictions, systemWeights, triggerPredictionSchema, resolvePredictionSchema } from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

export const api = {
  predictions: {
    list: {
      method: 'GET' as const,
      path: '/api/predictions' as const,
      responses: {
        200: z.array(z.custom<typeof predictions.$inferSelect>()),
      },
    },
    trigger: {
      method: 'POST' as const,
      path: '/api/predictions/trigger' as const,
      input: triggerPredictionSchema,
      responses: {
        200: z.custom<typeof predictions.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    resolve: {
      method: 'POST' as const,
      path: '/api/predictions/:id/resolve' as const,
      input: resolvePredictionSchema,
      responses: {
        200: z.custom<typeof predictions.$inferSelect>(),
        400: errorSchemas.validation,
        404: errorSchemas.notFound,
      },
    },
  },
  weights: {
    get: {
      method: 'GET' as const,
      path: '/api/weights' as const,
      responses: {
        200: z.custom<typeof systemWeights.$inferSelect>(),
      },
    }
  }
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}

export type TriggerPredictionInput = z.infer<typeof api.predictions.trigger.input>;
export type ResolvePredictionInput = z.infer<typeof api.predictions.resolve.input>;
export type PredictionResponse = z.infer<typeof api.predictions.trigger.responses[200]>;
export type PredictionsListResponse = z.infer<typeof api.predictions.list.responses[200]>;
export type WeightsResponse = z.infer<typeof api.weights.get.responses[200]>;
