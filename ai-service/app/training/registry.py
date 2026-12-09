"""ModelRegistry of Figure 4.10: keeps model versions in MODEL_DIR and knows which one is active.

  models/<version>.joblib       the trained model
  models/<version>.json         its metrics
  models/active.json            {"version": "<active version>"}

A new version becomes active only if it is better than the active one (FR-6.6):
higher accuracy, or the same accuracy and a higher macro F1.
"""

import json
import os
import re
from datetime import datetime, timezone

from app.classifier.model import CategoryClassifier
from app.training.trainer import Metrics

_VERSION = re.compile(r"^v\d{8}-\d{6}$")


def new_version() -> str:
    return datetime.now(timezone.utc).strftime("v%Y%m%d-%H%M%S")


class ModelRegistry:
    def __init__(self, model_dir: str):
        self.model_dir = model_dir

    def _path(self, name: str) -> str:
        return os.path.join(self.model_dir, name)

    def _check(self, version: str) -> str:
        # Versions are used in file names: only our own format is accepted.
        if not _VERSION.match(version or ""):
            raise ValueError(f"Not a model version: {version!r}")
        return version

    def save(self, model: CategoryClassifier, metrics: Metrics) -> str:
        version = self._check(model.version)
        os.makedirs(self.model_dir, exist_ok=True)
        model.save(self._path(f"{version}.joblib"))
        with open(self._path(f"{version}.json"), "w", encoding="utf-8") as file:
            json.dump(metrics.as_dict(), file, indent=2)
        return version

    def active_version(self) -> str | None:
        try:
            with open(self._path("active.json"), encoding="utf-8") as file:
                return self._check(json.load(file)["version"])
        except (FileNotFoundError, KeyError, ValueError, json.JSONDecodeError):
            return None

    def metrics(self, version: str) -> dict:
        with open(self._path(f"{self._check(version)}.json"), encoding="utf-8") as file:
            return json.load(file)

    def load_active(self) -> CategoryClassifier | None:
        version = self.active_version()
        if version is None:
            return None
        return CategoryClassifier.load(self._path(f"{version}.joblib"))

    def activate_if_better(self, version: str) -> bool:
        new = self.metrics(version)
        current = self.active_version()
        if current is not None:
            old = self.metrics(current)
            if (new["accuracy"], new["macroF1"]) <= (old["accuracy"], old["macroF1"]):
                return False
        with open(self._path("active.json"), "w", encoding="utf-8") as file:
            json.dump({"version": version}, file)
        return True
