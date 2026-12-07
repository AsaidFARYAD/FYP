from app.config import get_settings


def test_settings_are_read_from_environment(monkeypatch):
    monkeypatch.setenv("AI_SERVICE_API_KEY", "abc")
    monkeypatch.setenv("MODEL_DIR", "some/dir")
    settings = get_settings()
    assert settings.api_key == "abc"
    assert settings.model_dir == "some/dir"


def test_api_key_defaults_to_empty(monkeypatch):
    monkeypatch.delenv("AI_SERVICE_API_KEY", raising=False)
    assert get_settings().api_key == ""
