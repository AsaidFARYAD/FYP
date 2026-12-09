"""FastAPI application of the AI service (SDD 4.4.1, Figure 4.10).

Internal endpoints, callable only by the Express API with the shared key (CI-3):
  POST /predict-category  top three categories with confidence (FR-6.1)
  POST /recommend         candidates ranked with Equation 2.1 and short reasons (FR-6.3, FR-6.4)
  POST /retrain           trains a new model on the base dataset plus the samples Express
                          sends, and activates it only if it is better (FR-6.6, D-51, D-73)
"""

import os

from typing import Literal

from fastapi import Depends, FastAPI, HTTPException, status
from pydantic import BaseModel, Field

from app.classifier.model import CategoryClassifier
from app.config import Settings, get_settings
from app.ranking.ranker import Candidate, Weights, rank
from app.security import require_api_key
from app.training.registry import ModelRegistry, new_version
from app.training.trainer import drop_rare_labels, load_samples, train

app = FastAPI(
    title="Community Hub AI Service",
    version="0.4.0",
    # Interactive docs stay off: this is an internal service (CI-3).
    docs_url=None,
    redoc_url=None,
    openapi_url=None,
)

# The loaded model is kept in memory. If a newer model is activated by the training
# command, it is loaded on the next request; no restart is needed.
_loaded: dict[str, CategoryClassifier] = {}


def get_classifier(settings: Settings = Depends(get_settings)) -> CategoryClassifier:
    registry = ModelRegistry(settings.model_dir)
    version = registry.active_version()
    if version is None:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "No trained model yet")
    if version not in _loaded:
        _loaded.clear()
        _loaded[version] = registry.load_active()
    return _loaded[version]


class PredictRequest(BaseModel):
    text: str = Field(min_length=1, max_length=1000)


class WeightsIn(BaseModel):
    w1: float = Field(ge=0, le=1)
    w2: float = Field(ge=0, le=1)
    w3: float = Field(ge=0, le=1)
    w4: float = Field(ge=0, le=1)
    w5: float = Field(ge=0, le=1)


class CandidateIn(BaseModel):
    id: str = Field(min_length=1, max_length=64)
    skillMatch: float = Field(ge=0, le=1)
    distanceKm: float = Field(ge=0)
    ratingAvg: float = Field(ge=0, le=5)
    ratingCount: int = Field(ge=0)
    reliability: float = Field(ge=0, le=1)
    availability: Literal["available", "busy", "off"]


class RecommendRequest(BaseModel):
    weights: WeightsIn
    dMaxKm: float = Field(gt=0)
    meanRating: float = Field(ge=0, le=5)
    priorCount: float = Field(ge=0)
    # PER-2: up to 500 providers are ranked (Express sends the nearest 500, D-77).
    candidates: list[CandidateIn] = Field(max_length=500)


class SampleIn(BaseModel):
    text: str = Field(min_length=1, max_length=1000)
    label: str = Field(min_length=1, max_length=60)


class RetrainRequest(BaseModel):
    samples: list[SampleIn] = Field(default_factory=list, max_length=50000)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "service": "ai"}


@app.post("/predict-category", dependencies=[Depends(require_api_key)])
def predict_category(body: PredictRequest, model: CategoryClassifier = Depends(get_classifier)):
    predictions = model.predict_top3(body.text)
    return {
        "version": model.version,
        "predictions": [{"category": p.category, "confidence": p.confidence} for p in predictions],
    }


@app.post("/recommend", dependencies=[Depends(require_api_key)])
def recommend(body: RecommendRequest):
    candidates = [Candidate(**c.model_dump()) for c in body.candidates]
    ranked = rank(candidates, Weights(**body.weights.model_dump()), body.dMaxKm, body.meanRating, body.priorCount)
    return {"ranked": ranked}


@app.post("/retrain", dependencies=[Depends(require_api_key)])
def retrain(body: RetrainRequest, settings: Settings = Depends(get_settings)):
    """Process 4.7 of Figure 4.19: train on 80%, test on 20%, compare, activate if better."""
    texts, labels = load_samples(settings.dataset_csv) if os.path.exists(settings.dataset_csv) else ([], [])
    texts += [s.text for s in body.samples]
    labels += [s.label.strip() for s in body.samples]
    texts, labels, skipped = drop_rare_labels(texts, labels)

    registry = ModelRegistry(settings.model_dir)
    previous = registry.active_version()
    try:
        model, metrics = train(texts, labels, new_version())
    except ValueError as err:  # fewer than 3 categories, or too few samples to split
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, str(err)) from err
    version = registry.save(model, metrics)
    activated = registry.activate_if_better(version)
    return {
        "version": version,
        "metrics": metrics.as_dict(),
        "activated": activated,
        "previous": {"version": previous, "metrics": registry.metrics(previous)} if previous else None,
        "skippedLabels": skipped,
    }
