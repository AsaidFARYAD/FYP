"""CategoryClassifier of Figure 4.10 (processes 4.2 and 4.3 of Figure 4.19, FR-6.1).

A scikit-learn pipeline with two steps:
  - TfidfVectorizer turns the preprocessed text into a TF-IDF vector
    (single words and word pairs, D-53);
  - MultinomialNB gives a probability for every category.
The three most likely categories are returned with their confidence (FR-6.1).
"""

from dataclasses import dataclass

import joblib
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.naive_bayes import MultinomialNB
from sklearn.pipeline import Pipeline

from app.preprocessing.text import transform


@dataclass(frozen=True)
class Prediction:
    category: str
    confidence: float


class CategoryClassifier:
    def __init__(self, version: str = "untrained"):
        self.version = version
        self.pipeline = Pipeline(
            [
                ("tfidf", TfidfVectorizer(preprocessor=transform, ngram_range=(1, 2))),
                ("nb", MultinomialNB()),
            ]
        )

    def fit(self, texts: list[str], labels: list[str]) -> None:
        self.pipeline.fit(texts, labels)

    @property
    def categories(self) -> list[str]:
        return list(self.pipeline.classes_)

    def probabilities(self, texts: list[str]):
        """One row per text, one column per category (in the order of `categories`)."""
        return self.pipeline.predict_proba(texts)

    def predict_top3(self, text: str) -> list[Prediction]:
        row = self.probabilities([text])[0]
        best = row.argsort()[::-1][:3]
        return [Prediction(self.categories[i], round(float(row[i]), 4)) for i in best]

    def save(self, path: str) -> None:
        joblib.dump({"version": self.version, "pipeline": self.pipeline}, path)

    @classmethod
    def load(cls, path: str) -> "CategoryClassifier":
        # Only files written by our own trainer are loaded (joblib files can run code).
        data = joblib.load(path)
        model = cls(data["version"])
        model.pipeline = data["pipeline"]
        return model
