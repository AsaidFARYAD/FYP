"""Trainer and registry on the development sample (D-50). These tests check that the
pipeline works; the scores of the development sample are not the AI-1/AI-2 evaluation."""

from app.training.registry import ModelRegistry
from app.training.trainer import Metrics, load_samples, train

SAMPLE = "data/raw/dev-sample.csv"


def test_the_sample_has_15_categories_in_two_languages():
    texts, labels = load_samples(SAMPLE)
    assert len(set(labels)) == 15
    assert all(labels.count(c) >= 20 for c in set(labels))
    assert len(texts) == len(labels)


def test_training_returns_metrics_for_the_20_percent_test_part():
    texts, labels = load_samples(SAMPLE)
    model, metrics = train(texts, labels, "v20260101-000000")
    assert metrics.sampleCount == len(texts)
    assert metrics.testCount == round(len(texts) * 0.2)
    for value in (metrics.accuracy, metrics.macroF1, metrics.top3Accuracy):
        assert 0 <= value <= 1
    assert metrics.top3Accuracy >= metrics.accuracy  # the top 3 always contains the top 1
    top3 = model.predict_top3("ghar ki wiring kharab hai bijlee nahi aa rahi")
    assert len(top3) == 3
    assert top3[0].category == "Electrician"
    assert top3[0].confidence >= top3[1].confidence >= top3[2].confidence


def metrics(accuracy, f1=0.5):
    return Metrics(accuracy=accuracy, macroF1=f1, top3Accuracy=0.9, sampleCount=10, testCount=2)


def test_registry_activates_only_a_better_model(tmp_path):
    texts, labels = load_samples(SAMPLE)
    model, _ = train(texts, labels, "v20260101-000001")
    registry = ModelRegistry(str(tmp_path))
    assert registry.load_active() is None

    first = registry.save(model, metrics(0.7))
    assert registry.activate_if_better(first) is True  # the first model always becomes active

    model.version = "v20260101-000002"
    worse = registry.save(model, metrics(0.6))
    assert registry.activate_if_better(worse) is False
    assert registry.active_version() == first

    model.version = "v20260101-000003"
    better = registry.save(model, metrics(0.8))
    assert registry.activate_if_better(better) is True
    assert registry.load_active().version == better


def test_registry_refuses_versions_that_are_not_its_own_format(tmp_path):
    registry = ModelRegistry(str(tmp_path))
    try:
        registry.metrics("../../etc/passwd")
    except ValueError:
        return
    raise AssertionError("an unsafe version name was accepted")
