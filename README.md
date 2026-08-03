# Adaptive Prediction Engine

A sequence predictor that learns from its own mistakes — every outcome feeds a
reward signal that reweights the ensemble before the next call.

![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?style=flat-square&logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Status](https://img.shields.io/badge/status-active-F98E08?style=flat-square)

---

## Problem

A model trained once and deployed forever decays. If the process you are predicting
drifts — and most real sequences drift — yesterday's weights are actively wrong
today, and a static model has no way to notice.

This engine treats prediction as an **online learning** problem instead. It makes a
call, records the outcome, computes reward, and updates its own ensemble weights
before the next prediction. No retraining job, no redeployment.

## Approach

Four independent signals vote, each with a learned weight:

| Signal | Initial weight | What it captures |
|---|---|---|
| `w_rule` | 0.40 | Deterministic rule matches |
| `w_size_transition` | 0.25 | BIG ⇄ SMALL transition probabilities |
| `w_digit_transition` | 0.20 | Digit-level Markov structure |
| `w_global_bias` | 0.15 | Long-run base rate |

Weights update by reward at `learning_rate = 0.01`. Every prediction is persisted
with its full feature vector, so the decision is reconstructable after the fact —
which matters, because an adaptive system you cannot audit is a liability.

Schema (Drizzle + PostgreSQL):

```ts
predictions      // timestamp, predictionLabel, confidence, probBig, probSmall,
                 // actualResult, reward, features (jsonb), isCorrect
systemWeights    // the four weights + learningRate, updated in place
```

## Results

| Property | Value |
|---|---|
| Output | `BIG` / `SMALL` with calibrated confidence |
| Class probabilities | `probBig`, `probSmall` — stored, not just argmax |
| Learning | Online, reward-driven, `lr = 0.01` |
| Auditability | Full feature vector persisted per prediction |
| Accuracy tracking | `isCorrect` per row, queryable over any window |

## Quickstart

```bash
git clone https://github.com/HariKarthick22/adaptive-prediction-engine.git
cd adaptive-prediction-engine
npm install

export DATABASE_URL="postgres://user:pass@localhost:5432/predict"
npm run db:push        # apply the Drizzle schema
npx tsx seed.ts        # optional: seed historical rows
npm run dev            # http://localhost:5000
```

## Structure

```
server/
  index.ts        Express entry point
  routes.ts       prediction and result-recording endpoints
  storage.ts      persistence layer
  db.ts           Drizzle connection
shared/
  schema.ts       predictions + systemWeights tables
  routes.ts       shared route contracts
seed.ts           historical data seeding
drizzle.config.ts
```

## Data

Predictions and weights live in PostgreSQL. `seed.ts` loads historical sequences
for cold-start. No external dataset is bundled.

## Limitations

- **Accuracy is sequence-dependent.** The ensemble adapts to the process it is fed;
  it carries no guarantee on an unseen distribution, and short-run accuracy will
  swing widely.
- Requires a reachable `DATABASE_URL` — the engine is stateless without it.
- `learning_rate = 0.01` is unvalidated. It has not been tuned against a held-out
  set, and a poor choice shows up as either sluggish adaptation or oscillation.
- No confidence calibration check. Reported confidence is the model's own estimate
  and has not been verified against realised frequencies.
- Predicting a genuinely random process is not possible. If the underlying sequence
  has no structure, this will find none, and any apparent edge is noise.

## License

MIT
