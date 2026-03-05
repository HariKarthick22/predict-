import { db } from "./server/db";
import { predictions } from "./shared/schema";

async function seed() {
  try {
    await db.insert(predictions).values([
      { lastNumBottom: 4, predictedNumTop: 2, predictionLabel: 'BIG', confidence: 0.65, probBig: 0.65, probSmall: 0.35, reward: -1, isCorrect: false, timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000) },
      { lastNumBottom: 7, predictedNumTop: 5, predictionLabel: 'SMALL', confidence: 0.58, probBig: 0.42, probSmall: 0.58, reward: 1, isCorrect: true, timestamp: new Date(Date.now() - 12 * 60 * 60 * 1000) },
      { lastNumBottom: 5, predictedNumTop: 2, predictionLabel: 'BIG', confidence: 0.72, probBig: 0.72, probSmall: 0.28, reward: -1, isCorrect: false, timestamp: new Date(Date.now() - 6 * 60 * 60 * 1000) },
      { lastNumBottom: 9, predictedNumTop: null, predictionLabel: 'SMALL', confidence: 0.62, probBig: 0.38, probSmall: 0.62, reward: null, isCorrect: null, timestamp: new Date(Date.now() - 1 * 60 * 60 * 1000) }
    ]);
    console.log("Seeded database with initial predictions");
  } catch (e) {
    console.error("Error seeding:", e);
  }
  process.exit(0);
}

seed();