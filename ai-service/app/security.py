"""Internal API authentication (CI-3: only the Express API may call the AI service).

Every AI endpoint (/predict-category, /recommend, /retrain) will depend on
`require_api_key`. The Express server sends the shared key in the X-API-Key header.
"""

import hmac

from fastapi import Depends, Header, HTTPException, status

from app.config import Settings, get_settings


def require_api_key(
    x_api_key: str | None = Header(default=None),
    settings: Settings = Depends(get_settings),
) -> None:
    # If no key is configured, refuse everything rather than allow everything.
    if not settings.api_key:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="AI service API key is not configured",
        )
    # compare_digest takes the same time for any wrong key (no timing leak).
    if x_api_key is None or not hmac.compare_digest(x_api_key, settings.api_key):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or missing API key",
        )
