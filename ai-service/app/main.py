"""FastAPI application of the AI service (SDD 4.4.1, Figure 4.10).

Internal endpoints, callable only by the Express API with the shared key (CI-3):
  POST /predict-category  top three categories with confidence (FR-6.1)
  POST /recommend         candidates ranked with Equation 2.1 and short reasons (FR-6.3, FR-6.4)
/retrain comes with the admin screen in Increment 6 (FR-6.6, D-51).
"""

from typing import Literal

from fastapi import Depends, FastAPI, HTTPException, status
from pydantic import BaseModel, Field

from app.classifier.model import CategoryClassifier
from app.config import Settings, get_settings
from app.ranking.ranker import Candidate, Weights, rank
from app.security import require_api_key
from app.training.registry import ModelRegistry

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
    candidates: list[CandidateIn] = Field(max_length=200)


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
