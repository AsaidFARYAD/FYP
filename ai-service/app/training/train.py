"""Command to train the classifier from a CSV file (D-52).

    python -m app.training.train                          # uses data/raw/dev-sample.csv
    python -m app.training.train data/raw/collected.csv   # the team's dataset

Trains on 80%, tests on 20%, prints the metrics against AI-1 and AI-2, saves the
model in MODEL_DIR and makes it active if it is better than the active one.
Restart the AI service afterwards so it loads the new model.
"""

import sys

from app.config import get_settings
from app.training.registry import ModelRegistry, new_version
from app.training.trainer import load_samples, train

DEFAULT_CSV = "data/raw/dev-sample.csv"


def main(csv_path: str) -> None:
    texts, labels = load_samples(csv_path)
    model, metrics = train(texts, labels, new_version())
    registry = ModelRegistry(get_settings().model_dir)
    version = registry.save(model, metrics)
    activated = registry.activate_if_better(version)

    print(f"Samples: {metrics.sampleCount} in {len(set(labels))} categories ({metrics.testCount} kept for testing)")
    print(f"Accuracy {metrics.accuracy:.1%}, macro F1 {metrics.macroF1:.3f}, top-3 accuracy {metrics.top3Accuracy:.1%}")
    for target, passed in metrics.meets_targets().items():
        print(f"{target}: {'met' if passed else 'NOT met'}")
    print(f"Saved {version}; {'now active' if activated else 'not better than the active model, so not activated'}")
    if csv_path.endswith("dev-sample.csv"):
        print("Note: this is the development sample (D-50), not the collected dataset. "
              "These numbers are not the AI-1/AI-2 evaluation.")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else DEFAULT_CSV)
