"""ModelTrainer of Figure 4.10 (process 4.7 of Figure 4.19, SDD 3.9).

Reads labelled samples, keeps 20% aside for testing (stratified, seed 42, D-53),
trains a CategoryClassifier on the other 80% and measures it on the test part:
  - accuracy and macro F1 (AI-1: at least 80% and 0.75),
  - top-3 accuracy: the right category is among the three suggestions (AI-2: 95%).
"""

import csv
from dataclasses import asdict, dataclass

from sklearn.metrics import accuracy_score, f1_score
from sklearn.model_selection import train_test_split

from app.classifier.model import CategoryClassifier

TEST_SIZE = 0.2
SEED = 42
AI_1_ACCURACY, AI_1_MACRO_F1, AI_2_TOP3 = 0.80, 0.75, 0.95


@dataclass(frozen=True)
class Metrics:
    accuracy: float
    macroF1: float
    top3Accuracy: float
    sampleCount: int
    testCount: int

    def as_dict(self) -> dict:
        return asdict(self)

    def meets_targets(self) -> dict[str, bool]:
        return {
            "AI-1": self.accuracy >= AI_1_ACCURACY and self.macroF1 >= AI_1_MACRO_F1,
            "AI-2": self.top3Accuracy >= AI_2_TOP3,
        }


def load_samples(csv_path: str) -> tuple[list[str], list[str]]:
    """Reads a CSV with the columns `text` and `category`."""
    texts, labels = [], []
    with open(csv_path, encoding="utf-8", newline="") as file:
        for row in csv.DictReader(file):
            text, category = (row.get("text") or "").strip(), (row.get("category") or "").strip()
            if text and category:
                texts.append(text)
                labels.append(category)
    return texts, labels


def drop_rare_labels(texts: list[str], labels: list[str], minimum: int = 2):
    """The stratified 80/20 split needs at least two samples of each category.
    Returns the kept texts and labels and the categories that were left out."""
    counts: dict[str, int] = {}
    for label in labels:
        counts[label] = counts.get(label, 0) + 1
    rare = sorted(label for label, n in counts.items() if n < minimum)
    kept = [(t, l) for t, l in zip(texts, labels) if counts[l] >= minimum]
    return [t for t, _ in kept], [l for _, l in kept], rare


def top3_accuracy(model: CategoryClassifier, texts: list[str], labels: list[str]) -> float:
    rows = model.probabilities(texts)
    hits = 0
    for row, label in zip(rows, labels):
        best3 = [model.categories[i] for i in row.argsort()[::-1][:3]]
        hits += label in best3
    return hits / len(labels)


def evaluate(model: CategoryClassifier, texts: list[str], labels: list[str], sample_count: int) -> Metrics:
    predicted = model.pipeline.predict(texts)
    return Metrics(
        accuracy=round(accuracy_score(labels, predicted), 4),
        macroF1=round(f1_score(labels, predicted, average="macro", zero_division=0), 4),
        top3Accuracy=round(top3_accuracy(model, texts, labels), 4),
        sampleCount=sample_count,
        testCount=len(labels),
    )


def train(texts: list[str], labels: list[str], version: str) -> tuple[CategoryClassifier, Metrics]:
    """80/20 split, train on 80%, measure on 20%. Returns the model and its metrics."""
    if len(set(labels)) < 3:
        raise ValueError("At least 3 categories are needed (the model suggests the top 3).")
    train_x, test_x, train_y, test_y = train_test_split(
        texts, labels, test_size=TEST_SIZE, random_state=SEED, stratify=labels
    )
    model = CategoryClassifier(version)
    model.fit(train_x, train_y)
    return model, evaluate(model, test_x, test_y, len(texts))
