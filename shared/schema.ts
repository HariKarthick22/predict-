import { pgTable, serial, text, integer, boolean, timestamp, real, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const predictions = pgTable("predictions", {
  id: serial("id").primaryKey(),
  timestamp: timestamp("timestamp").defaultNow().notNull(),
  lastNumBottom: integer("last_num_bottom").notNull(),
  predictedNumTop: integer("predicted_num_top"),
  predictionLabel: text("prediction_label").notNull(), // BIG or SMALL
  confidence: real("confidence").notNull(),
  probBig: real("prob_big").notNull(),
  probSmall: real("prob_small").notNull(),
  actualResult: text("actual_result"), // BIG or SMALL, filled when actual result is known
  actualTopNum: integer("actual_top_num"),
  reward: real("reward"),
  features: jsonb("features"),
  isCorrect: boolean("is_correct")
});

export const systemWeights = pgTable("system_weights", {
  id: serial("id").primaryKey(),
  wRule: real("w_rule").default(0.4).notNull(),
  wSizeTransition: real("w_size_transition").default(0.25).notNull(),
  wDigitTransition: real("w_digit_transition").default(0.2).notNull(),
  wGlobalBias: real("w_global_bias").default(0.15).notNull(),
  learningRate: real("learning_rate").default(0.01).notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertPredictionSchema = createInsertSchema(predictions).omit({ id: true, timestamp: true });
export const insertSystemWeightsSchema = createInsertSchema(systemWeights).omit({ id: true, updatedAt: true });

export type Prediction = typeof predictions.$inferSelect;
export type InsertPrediction = z.infer<typeof insertPredictionSchema>;
export type SystemWeights = typeof systemWeights.$inferSelect;
export type InsertSystemWeights = z.infer<typeof insertSystemWeightsSchema>;

// API request schemas
export const triggerPredictionSchema = z.object({
  lastNumBottom: z.number().min(0).max(9)
});
export type TriggerPredictionRequest = z.infer<typeof triggerPredictionSchema>;

export const resolvePredictionSchema = z.object({
  actualResult: z.enum(["BIG", "SMALL"]),
  actualTopNum: z.number().min(0).max(9).optional()
});
export type ResolvePredictionRequest = z.infer<typeof resolvePredictionSchema>;
