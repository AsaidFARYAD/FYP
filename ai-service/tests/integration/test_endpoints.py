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


def test_recommend_ranks_500_providers_within_2_seconds(client):
    """PER-2: ranking of up to 500 providers within 2 seconds; more than 500 is refused."""
    import time
    many = [{"id": f"p{i}", "skillMatch": 1 if i % 2 else 0.5, "distanceKm": i % 10, "ratingAvg": (i % 5) + 0.5,
             "ratingCount": i % 30, "reliability": (i % 10) / 10, "availability": "available" if i % 3 else "busy"}
            for i in range(500)]
    start = time.perf_counter()
    response = client.post("/recommend", json=recommend_body(candidates=many), headers=HEADERS)
    elapsed = time.perf_counter() - start
    assert response.status_code == 200
    assert len(response.json()["ranked"]) == 500
    assert elapsed < 2, f"took {elapsed:.2f} s"
    too_many = many + [{**many[0], "id": "p500"}]
    assert client.post("/recommend", json=recommend_body(candidates=too_many), headers=HEADERS).status_code == 422


# ---- /retrain (FR-6.6, D-73) ----

def retrain_client(tmp_path, csv="data/raw/dev-sample.csv"):
    main.app.dependency_overrides[get_settings] = lambda: Settings(api_key=KEY, model_dir=str(tmp_path), dataset_csv=csv)
    return TestClient(main.app)


def test_retrain_needs_the_api_key(client):
    assert client.post("/retrain", json={"samples": []}).status_code == 401


def test_first_retrain_is_activated(tmp_path):
    client = retrain_client(tmp_path)
    try:
        response = client.post("/retrain", json={"samples": [{"text": "fan not working", "label": "Electrician"}]}, headers=HEADERS)
        assert response.status_code == 200
        body = response.json()
        assert body["activated"] is True
        assert body["previous"] is None
        assert 0 <= body["metrics"]["accuracy"] <= 1
        assert body["metrics"]["sampleCount"] == 301  # 300 lines in the CSV plus the one sample
        assert ModelRegistry(str(tmp_path)).active_version() == body["version"]
    finally:
        main.app.dependency_overrides.clear()


def test_a_model_that_is_not_better_is_not_activated(tmp_path, trained):
    # The same data again gives the same accuracy, which is not better (D-73).
    client = retrain_client(tmp_path)
    try:
        body = client.post("/retrain", json={"samples": []}, headers=HEADERS).json()
        assert body["previous"]["version"] == "v20260101-000000"
        assert body["activated"] is False
        assert ModelRegistry(str(tmp_path)).active_version() == "v20260101-000000"
    finally:
        main.app.dependency_overrides.clear()


def test_a_category_with_one_sample_is_left_out(tmp_path):
    client = retrain_client(tmp_path)
    try:
        body = client.post("/retrain", json={"samples": [{"text": "solar panel cleaning", "label": "Solar"}]}, headers=HEADERS).json()
        assert body["skippedLabels"] == ["Solar"]
    finally:
        main.app.dependency_overrides.clear()


def test_too_few_categories_is_422(tmp_path):
    client = retrain_client(tmp_path, csv="no-such-file.csv")
    try:
        samples = [{"text": f"text {i}", "label": "A" if i % 2 else "B"} for i in range(10)]
        assert client.post("/retrain", json={"samples": samples}, headers=HEADERS).status_code == 422
    finally:
        main.app.dependency_overrides.clear()
