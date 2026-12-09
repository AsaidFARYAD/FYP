"""/predict-category and /recommend through HTTP, with a model trained into a temporary folder."""

import pytest
from fastapi.testclient import TestClient

from app import main
from app.config import Settings, get_settings
from app.training.registry import ModelRegistry
from app.training.trainer import load_samples, train

KEY = "test-key-123"
HEADERS = {"X-API-Key": KEY}


@pytest.fixture
def client(tmp_path):
    main._loaded.clear()
    main.app.dependency_overrides[get_settings] = lambda: Settings(api_key=KEY, model_dir=str(tmp_path))
    yield TestClient(main.app)
    main.app.dependency_overrides.clear()
    main._loaded.clear()


@pytest.fixture
def trained(tmp_path):
    texts, labels = load_samples("data/raw/dev-sample.csv")
    model, metrics = train(texts, labels, "v20260101-000000")
    registry = ModelRegistry(str(tmp_path))
    registry.activate_if_better(registry.save(model, metrics))


def test_predict_needs_the_api_key(client, trained):
    assert client.post("/predict-category", json={"text": "fan repair"}).status_code == 401


def test_predict_without_a_trained_model_is_503(client):
    response = client.post("/predict-category", json={"text": "fan repair"}, headers=HEADERS)
    assert response.status_code == 503


def test_predict_returns_the_top_three_with_confidence(client, trained):
    response = client.post("/predict-category", json={"text": "AC not cooling, needs gas"}, headers=HEADERS)
    assert response.status_code == 200
    body = response.json()
    assert body["version"] == "v20260101-000000"
    assert len(body["predictions"]) == 3
    assert body["predictions"][0]["category"] == "AC & Refrigeration Repair"
    assert 0 < body["predictions"][0]["confidence"] <= 1


@pytest.mark.parametrize("text", ["", "x" * 1001])
def test_predict_refuses_empty_or_too_long_text(client, trained, text):
    assert client.post("/predict-category", json={"text": text}, headers=HEADERS).status_code == 422


def recommend_body(**over):
    body = {
        "weights": {"w1": 0.35, "w2": 0.25, "w3": 0.2, "w4": 0.1, "w5": 0.1},
        "dMaxKm": 10, "meanRating": 4.0, "priorCount": 3,
        "candidates": [
            {"id": "far", "skillMatch": 1, "distanceKm": 8, "ratingAvg": 0, "ratingCount": 0, "reliability": 0, "availability": "busy"},
            {"id": "near", "skillMatch": 1, "distanceKm": 1, "ratingAvg": 4.6, "ratingCount": 12, "reliability": 1, "availability": "available"},
        ],
    }
    return {**body, **over}


def test_recommend_ranks_with_reasons(client):
    response = client.post("/recommend", json=recommend_body(), headers=HEADERS)
    assert response.status_code == 200
    ranked = response.json()["ranked"]
    assert [r["id"] for r in ranked] == ["near", "far"]
    assert ranked[0]["reasons"] and ranked[0]["reason"]


def test_recommend_needs_the_key_and_valid_input(client):
    assert client.post("/recommend", json=recommend_body()).status_code == 401
    bad = recommend_body(weights={"w1": 2, "w2": 0, "w3": 0, "w4": 0, "w5": 0})
    assert client.post("/recommend", json=bad, headers=HEADERS).status_code == 422
