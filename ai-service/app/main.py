"""FastAPI application of the AI service (SDD 4.4.1, Figure 4.10).

Foundation only: /health is the setup check. The protected endpoints
/predict-category, /recommend and /retrain are added in Increment 4, each with
`dependencies=[Depends(require_api_key)]`.
"""

from fastapi import FastAPI

app = FastAPI(
    title="Community Hub AI Service",
    version="0.1.0",
    # Interactive docs stay off: this is an internal service (CI-3).
    docs_url=None,
    redoc_url=None,
    openapi_url=None,
)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "service": "ai"}
