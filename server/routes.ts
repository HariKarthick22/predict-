import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import fs from "fs";
import path from "path";

// Initialize data from dataset
let historicalRecords: any[] = [];
try {
  const dataPath = path.join(process.cwd(), "attached_assets", "Pasted--records-last-num-bottom-4-predicted-num-top-2-predicti_1772689005521.txt");
  if (fs.existsSync(dataPath)) {
    const rawData = fs.readFileSync(dataPath, "utf-8");
    const parsed = JSON.parse(rawData);
    if (parsed.records) {
      historicalRecords = parsed.records;
    }
  }
} catch (e) {
  console.error("Error loading historical records", e);
}

// Helper: classify size
function getSize(num: number): "BIG" | "SMALL" {
  return num >= 5 ? "BIG" : "SMALL";
}

// Compute Engine logic
async function runPredictionEngine(lastNumBottom: number) {
  // 1. Load weights
  const weights = await storage.getSystemWeights();
  
  // Combine historical records and past predictions from DB
  const dbPredictions = await storage.getPredictions();
  const validDbRecords = dbPredictions.filter(p => p.actualTopNum !== null).map(p => ({
    last_num_bottom: p.lastNumBottom,
    predicted_num_top: p.actualTopNum,
    prediction: getSize(p.actualTopNum!)
  }));
  
  const allRecords = [...historicalRecords, ...validDbRecords];
  
  // Fallback to random if not enough data
  if (allRecords.length < 10) {
    const probBig = 0.5;
    const probSmall = 0.5;
    const predictionLabel = Math.random() > 0.5 ? "BIG" : "SMALL";
    return {
      predictionLabel,
      confidence: 0.5,
      probBig,
      probSmall,
      features: { fallback: true }
    };
  }

  // 1. Predefined Rule Match (Signal 1)
  // Look for exact match in historical transitions
  const matchingRecords = allRecords.filter(r => r.last_num_bottom === lastNumBottom);
  let ruleScoreBig = 0;
  let ruleScoreSmall = 0;
  if (matchingRecords.length > 0) {
    const bigMatches = matchingRecords.filter(r => r.prediction === "BIG").length;
    ruleScoreBig = bigMatches / matchingRecords.length;
    ruleScoreSmall = 1 - ruleScoreBig;
  }

  // 2. Size Transition Probability (Signal 2)
  // Last round size -> Next round size
  const lastSize = getSize(lastNumBottom);
  let sizeTransBig = 1; // Laplace smoothing (+1)
  let sizeTransSmall = 1; 
  let totalTransitions = 2; // Laplace (+2)
  
  for (let i = 0; i < allRecords.length - 1; i++) {
    const curr = allRecords[i];
    const next = allRecords[i+1];
    if (getSize(curr.predicted_num_top || 0) === lastSize) {
      if (next.prediction === "BIG") sizeTransBig++;
      else sizeTransSmall++;
      totalTransitions++;
    }
  }
  const probSizeBig = sizeTransBig / totalTransitions;
  const probSizeSmall = sizeTransSmall / totalTransitions;

  // 3. Digit Transition Probability (Signal 3)
  let digitTransBig = 1;
  let digitTransSmall = 1;
  let totalDigitTransitions = 2;
  
  for (const r of matchingRecords) {
    if (r.prediction === "BIG") digitTransBig++;
    else digitTransSmall++;
    totalDigitTransitions++;
  }
  const probDigitBig = digitTransBig / totalDigitTransitions;
  const probDigitSmall = digitTransSmall / totalDigitTransitions;

  // 4. Global BIG/SMALL frequency (Signal 4)
  const totalBig = allRecords.filter(r => r.prediction === "BIG").length;
  const totalSmall = allRecords.length - totalBig;
  const globalProbBig = totalBig / allRecords.length;
  const globalProbSmall = totalSmall / allRecords.length;

  // Combine Signals
  const scoreBig = 
    (ruleScoreBig * weights.wRule) + 
    (probSizeBig * weights.wSizeTransition) +
    (probDigitBig * weights.wDigitTransition) +
    (globalProbBig * weights.wGlobalBias);
    
  const scoreSmall = 
    (ruleScoreSmall * weights.wRule) + 
    (probSizeSmall * weights.wSizeTransition) +
    (probDigitSmall * weights.wDigitTransition) +
    (globalProbSmall * weights.wGlobalBias);

  // Normalize scores to probabilities
  const totalScore = scoreBig + scoreSmall;
  const probBig = scoreBig / totalScore;
  const probSmall = scoreSmall / totalScore;

  const predictionLabel = probBig > probSmall ? "BIG" : "SMALL";
  const confidence = Math.max(probBig, probSmall);

  return {
    predictionLabel,
    confidence,
    probBig,
    probSmall,
    features: {
      ruleScoreBig, ruleScoreSmall,
      probSizeBig, probSizeSmall,
      probDigitBig, probDigitSmall,
      globalProbBig, globalProbSmall
    }
  };
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  app.get(api.predictions.list.path, async (req, res) => {
    const items = await storage.getPredictions();
    res.json(items);
  });

  app.post(api.predictions.trigger.path, async (req, res) => {
    try {
      const input = api.predictions.trigger.input.parse(req.body);
      
      const engineResult = await runPredictionEngine(input.lastNumBottom);
      
      const prediction = await storage.createPrediction({
        lastNumBottom: input.lastNumBottom,
        predictionLabel: engineResult.predictionLabel,
        confidence: engineResult.confidence,
        probBig: engineResult.probBig,
        probSmall: engineResult.probSmall,
        features: engineResult.features as any,
      });

      res.status(200).json(prediction);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post(api.predictions.resolve.path, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const input = api.predictions.resolve.input.parse(req.body);
      
      const prediction = await storage.getPrediction(id);
      if (!prediction) {
        return res.status(404).json({ message: "Prediction not found" });
      }

      if (prediction.actualResult) {
        return res.status(400).json({ message: "Prediction already resolved" });
      }

      const isCorrect = prediction.predictionLabel === input.actualResult;
      const reward = isCorrect ? 1 : -1;

      // Update Prediction
      const updatedPrediction = await storage.updatePrediction(id, {
        actualResult: input.actualResult,
        actualTopNum: input.actualTopNum,
        isCorrect,
        reward
      });

      // RL Weight Update
      const weights = await storage.getSystemWeights();
      const lr = weights.learningRate;
      
      // Calculate signal contributions
      const f = prediction.features as any;
      let wRule = weights.wRule;
      let wSize = weights.wSizeTransition;
      let wDigit = weights.wDigitTransition;
      let wGlobal = weights.wGlobalBias;

      if (f && !f.fallback) {
        // Did each signal predict correctly?
        const ruleCorrect = (f.ruleScoreBig > f.ruleScoreSmall ? "BIG" : "SMALL") === input.actualResult;
        const sizeCorrect = (f.probSizeBig > f.probSizeSmall ? "BIG" : "SMALL") === input.actualResult;
        const digitCorrect = (f.probDigitBig > f.probDigitSmall ? "BIG" : "SMALL") === input.actualResult;
        const globalCorrect = (f.globalProbBig > f.globalProbSmall ? "BIG" : "SMALL") === input.actualResult;

        wRule += lr * (ruleCorrect ? 1 : -1);
        wSize += lr * (sizeCorrect ? 1 : -1);
        wDigit += lr * (digitCorrect ? 1 : -1);
        wGlobal += lr * (globalCorrect ? 1 : -1);

        // Clamp to avoid negatives and normalize
        wRule = Math.max(0.01, wRule);
        wSize = Math.max(0.01, wSize);
        wDigit = Math.max(0.01, wDigit);
        wGlobal = Math.max(0.01, wGlobal);

        const total = wRule + wSize + wDigit + wGlobal;
        wRule /= total;
        wSize /= total;
        wDigit /= total;
        wGlobal /= total;

        await storage.updateSystemWeights({
          wRule, wSizeTransition: wSize, wDigitTransition: wDigit, wGlobalBias: wGlobal
        });
      }

      res.status(200).json(updatedPrediction);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.get(api.weights.get.path, async (req, res) => {
    const weights = await storage.getSystemWeights();
    res.json(weights);
  });

  return httpServer;
}
