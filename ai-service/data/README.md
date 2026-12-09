# AI training data

| File | What it is |
|---|---|
| `raw/dev-sample.csv` | **Development sample, not collected data (D-50).** 300 short job texts, 20 per service category (10 English, 10 Roman Urdu), written by the developer only to build and test the pipeline. Its scores are not the AI-1 / AI-2 evaluation. |

## The collected dataset (SDD 3.9)

The team's dataset goes into `raw/` as a CSV file with two columns:

```
text,category
"ghar ki wiring kharab hai",Electrician
```

- `category` must be one of the 15 service category names exactly as in the app (for example `AC & Refrigeration Repair`).
- At least 1,500 rows, at least 100 per category, English and Roman Urdu, anonymised (no names, phone numbers or addresses).

Train and evaluate it (80% training, 20% test, AI-1 and AI-2 are printed):

```
python -m app.training.train data/raw/<your-file>.csv
```

The model is saved in `models/` and becomes active only if it is better than the active one.
