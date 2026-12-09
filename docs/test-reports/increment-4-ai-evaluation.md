# Increment 4: AI classifier evaluation (development sample)

> **These are not the AI-1 / AI-2 results.** SDD 3.9 asks for a collected dataset of at least 1,500 labelled job texts. It does not exist yet (D-50). This run uses the 300-line development sample written by the developer, only to show that training, testing and saving work. Repeat this report with the collected dataset.

- **Data:** `ai-service/data/raw/dev-sample.csv`: 300 lines, 15 services, 20 per service (10 English, 10 Roman Urdu)
- **Split:** 80% training (240), 20% test (60), stratified by service, seed 42 (D-53)
- **Model:** TF-IDF (single words and word pairs, after cleaning, Roman Urdu spellings and stop words) + Multinomial Naive Bayes, scikit-learn 1.9.1 defaults
- **Command:** `python -m app.training.train` (in `ai-service/`), 09/12/2026, version `v20261209-024624`

## Results on the 60 test lines

| Measure | Result | SDD target | Met? |
|---|---|---|---|
| Accuracy | 65.0% | ≥ 80% (AI-1) | No |
| Macro F1 | 0.639 | ≥ 0.75 (AI-1) | No |
| Right service among the top 3 | 85.0% | ≥ 95% (AI-2) | No |

F1 per service (4 test lines each, so one line changes a score by up to 0.25): Catering and Motor Mechanic 1.00; Mobile & Computer Repair 0.89; Driver 0.86; Beautician 0.75; Carpenter, Cleaner, Home Tutor and Tailor 0.67; AC & Refrigeration Repair and Painter 0.60; Welder 0.57; Mason 0.40; Electrician 0.25; Plumber 0.00.

**Confidence:** the top confidence on the test lines is between 0.07 and 0.16, far below the 60% threshold of FR-6.2. With only 16 training lines per service, Naive Bayes spreads the probability over all 15 services. So the post job form always asks the user to choose from the top three. This is expected to change with more data.

## Why the targets are not met, and what happens next

- 16 training lines per service are far too few; the SDD asks for at least 100 per service.
- The model settings were **not** tuned on these 60 lines: tuning on such a small test part would only fit these lines and say nothing about real jobs.
- Next: when the team adds the collected dataset to `ai-service/data/raw/` (format in `ai-service/data/README.md`), run `python -m app.training.train data/raw/<file>.csv` and record the new results here. If AI-1 or AI-2 is still missed, look at the per-service scores and the Roman Urdu spelling list first.
