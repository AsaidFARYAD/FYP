"""Reads the AI service settings from environment variables.

Start the service with `uvicorn app.main:app --env-file .env` so values from
ai-service/.env are loaded. The AI service has no write access to the business data
in MongoDB: the Express API is the owner of that data (SDD 4.3, MAIN-2).
"""

import os
from dataclasses import dataclass


@dataclass(frozen=True)
class Settings:
    api_key: str
    model_dir: str
    # Base dataset for /retrain (D-73): the development sample until the collected
    # dataset exists (D-50). The stored training samples are added to it.
    dataset_csv: str = "data/raw/dev-sample.csv"


def get_settings() -> Settings:
    return Settings(
        api_key=os.environ.get("AI_SERVICE_API_KEY", ""),
        model_dir=os.environ.get("MODEL_DIR", "models"),
        dataset_csv=os.environ.get("DATASET_CSV", "data/raw/dev-sample.csv"),
    )
