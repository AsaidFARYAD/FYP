"""The internal API key guard (CI-3), tested on a throwaway route so that no AI
endpoint has to exist yet."""

import pytest
from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient

from app.config import Settings, get_settings
from app.security import require_api_key

KEY = "test-key-123"


def make_client(configured_key: str) -> TestClient:
    app = FastAPI()

    @app.post("/protected", dependencies=[Depends(require_api_key)])
    def protected():
        return {"ok": True}

    app.dependency_overrides[get_settings] = lambda: Settings(
        api_key=configured_key, model_dir="models"
    )
    return TestClient(app)


def test_correct_key_is_accepted():
    response = make_client(KEY).post("/protected", headers={"X-API-Key": KEY})
    assert response.status_code == 200


@pytest.mark.parametrize("headers", [{}, {"X-API-Key": "wrong"}, {"X-API-Key": ""}])
def test_missing_or_wrong_key_is_rejected(headers):
    response = make_client(KEY).post("/protected", headers=headers)
    assert response.status_code == 401


def test_everything_is_refused_when_no_key_is_configured():
    response = make_client("").post("/protected", headers={"X-API-Key": ""})
    assert response.status_code == 503
