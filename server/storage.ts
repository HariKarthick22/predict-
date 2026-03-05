import { db } from "./db";
import { eq, desc } from "drizzle-orm";
import { 
  predictions, 
  systemWeights, 
  type Prediction, 
  type InsertPrediction, 
  type SystemWeights,
  type InsertSystemWeights
} from "@shared/schema";

export interface IStorage {
  getPredictions(): Promise<Prediction[]>;
  getPrediction(id: number): Promise<Prediction | undefined>;
  createPrediction(prediction: InsertPrediction): Promise<Prediction>;
  updatePrediction(id: number, prediction: Partial<Prediction>): Promise<Prediction>;
  
  getSystemWeights(): Promise<SystemWeights>;
  updateSystemWeights(weights: Partial<SystemWeights>): Promise<SystemWeights>;
}

export class DatabaseStorage implements IStorage {
  async getPredictions(): Promise<Prediction[]> {
    return await db.select().from(predictions).orderBy(desc(predictions.timestamp));
  }

  async getPrediction(id: number): Promise<Prediction | undefined> {
    const [prediction] = await db.select().from(predictions).where(eq(predictions.id, id));
    return prediction;
  }

  async createPrediction(prediction: InsertPrediction): Promise<Prediction> {
    const [newPrediction] = await db.insert(predictions).values(prediction).returning();
    return newPrediction;
  }

  async updatePrediction(id: number, update: Partial<Prediction>): Promise<Prediction> {
    const [updated] = await db.update(predictions)
      .set(update)
      .where(eq(predictions.id, id))
      .returning();
    return updated;
  }

  async getSystemWeights(): Promise<SystemWeights> {
    let [weights] = await db.select().from(systemWeights).limit(1);
    if (!weights) {
      const defaultWeights: InsertSystemWeights = {
        wRule: 0.4,
        wSizeTransition: 0.25,
        wDigitTransition: 0.2,
        wGlobalBias: 0.15,
        learningRate: 0.01
      };
      [weights] = await db.insert(systemWeights).values(defaultWeights).returning();
    }
    return weights;
  }

  async updateSystemWeights(update: Partial<SystemWeights>): Promise<SystemWeights> {
    const current = await this.getSystemWeights();
    const [updated] = await db.update(systemWeights)
      .set({ ...update, updatedAt: new Date() })
      .where(eq(systemWeights.id, current.id))
      .returning();
    return updated;
  }
}

export const storage = new DatabaseStorage();
