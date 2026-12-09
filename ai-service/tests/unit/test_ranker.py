"""Equation 2.1 with the SDD's starting weights."""

import pytest

from app.ranking.ranker import Candidate, Weights, bayesian_rating, rank

W = Weights(0.35, 0.25, 0.20, 0.10, 0.10)


def candidate(**over):
    base = dict(id="p", skillMatch=1, distanceKm=0, ratingAvg=0, ratingCount=0, reliability=0, availability="available")
    return Candidate(**{**base, **over})


def test_bayesian_rating_starts_new_providers_at_the_mean():
    assert bayesian_rating(0, 0, mean=4.0, prior_count=3) == 4.0
    assert bayesian_rating(5, 1, mean=4.0, prior_count=3) == pytest.approx(4.25)


def test_score_follows_equation_2_1():
    # Cp=1, Dp=1-2/10=0.8, Rp=4.5/5=0.9 (n large), Tp=0.5, Ap=0.5 (busy)
    c = candidate(distanceKm=2, ratingAvg=4.5, ratingCount=1_000_000, reliability=0.5, availability="busy")
    [result] = rank([c], W, d_max_km=10, mean_rating=4.0, prior_count=3)
    expected = 0.35 * 1 + 0.25 * 0.8 + 0.20 * 0.9 + 0.10 * 0.5 + 0.10 * 0.5
    assert result["score"] == pytest.approx(expected, abs=1e-4)


def test_distance_beyond_dmax_scores_zero_and_related_service_counts_half():
    far = candidate(id="far", distanceKm=15, availability="off")
    related = candidate(id="related", skillMatch=0.5, distanceKm=15, availability="off")
    results = {r["id"]: r["score"] for r in rank([far, related], W, 10, 0, 3)}
    assert results["far"] == pytest.approx(0.35)
    assert results["related"] == pytest.approx(0.175)


def test_best_first_and_nearer_first_on_a_tie():
    a = candidate(id="a", distanceKm=5)
    b = candidate(id="b", distanceKm=1)
    tie_far = candidate(id="c", distanceKm=12)
    tie_farther = candidate(id="d", distanceKm=11)
    order = [r["id"] for r in rank([a, b, tie_far, tie_farther], W, 10, 0, 3)]
    assert order == ["b", "a", "d", "c"]


def test_reason_names_the_two_strongest_factors():
    c = candidate(distanceKm=1.23, ratingAvg=4.6, ratingCount=20, availability="off", skillMatch=0.5)
    [result] = rank([c], W, 10, 4.0, 3)
    # Distance 0.25*0.877=0.219, rating 0.2*~0.91=0.18, related skill 0.35*0.5=0.175
    assert [r["factor"] for r in result["reasons"]] == ["distance", "rating"]
    assert result["reason"] == "1.2 km away, 4.6 rating"


def test_a_rating_without_reviews_is_never_given_as_a_reason():
    c = candidate(distanceKm=9.9, availability="off")
    [result] = rank([c], W, 10, 4.5, 3)
    assert "rating" not in [r["factor"] for r in result["reasons"]]
