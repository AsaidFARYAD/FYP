"""ProviderRanker of Figure 4.10 (processes 4.5 and 4.6 of Figure 4.19, FR-6.3, FR-6.4).

Express decides WHO may be recommended (eligibility, SDD 4.4.2 step 1). This module
decides HOW WELL each candidate fits, with the matching score of Equation 2.1:

    S(p) = w1*Cp + w2*Dp + w3*Rp + w4*Tp + w5*Ap

  Cp  skill match: 1 for the job's own service, 0.5 for a related service
  Dp  distance: max(0, 1 - d/dMax)
  Rp  Bayesian average rating / 5, with Rp = (C*m + r) / (C + n)   (BR-3)
  Tp  reliability: completed / accepted jobs                        (BR-4)
  Ap  availability: 1 available, 0.5 busy, 0 off

The weights come from the settings collection (AI-3). Each result carries the two
factors that added most to its score, so every recommendation can be explained (AI-4).
"""

from dataclasses import dataclass

AVAILABILITY_SCORE = {"available": 1.0, "busy": 0.5, "off": 0.0}


@dataclass(frozen=True)
class Candidate:
    id: str
    skillMatch: float  # 1 or 0.5
    distanceKm: float
    ratingAvg: float
    ratingCount: int
    reliability: float
    availability: str


@dataclass(frozen=True)
class Weights:
    w1: float
    w2: float
    w3: float
    w4: float
    w5: float


def bayesian_rating(avg: float, count: int, mean: float, prior_count: float) -> float:
    """Rp before dividing by 5: (C*m + sum of ratings) / (C + n)."""
    return (prior_count * mean + avg * count) / (prior_count + count)


def factors(c: Candidate, d_max_km: float, mean_rating: float, prior_count: float) -> dict[str, float]:
    """The five terms of Equation 2.1, each between 0 and 1."""
    return {
        "skill": c.skillMatch,
        "distance": max(0.0, 1 - c.distanceKm / d_max_km),
        "rating": bayesian_rating(c.ratingAvg, c.ratingCount, mean_rating, prior_count) / 5,
        "reliability": c.reliability,
        "availability": AVAILABILITY_SCORE.get(c.availability, 0.0),
    }


def score(terms: dict[str, float], w: Weights) -> float:
    return (w.w1 * terms["skill"] + w.w2 * terms["distance"] + w.w3 * terms["rating"]
            + w.w4 * terms["reliability"] + w.w5 * terms["availability"])


def reasons(c: Candidate, terms: dict[str, float], w: Weights) -> list[dict]:
    """The two factors that added most to the score, with values a person can read."""
    added = {
        "skill": w.w1 * terms["skill"],
        "distance": w.w2 * terms["distance"],
        # A rating or job record only explains something once it exists.
        "rating": w.w3 * terms["rating"] if c.ratingCount > 0 else 0.0,
        "reliability": w.w4 * terms["reliability"],
        "availability": w.w5 * terms["availability"],
    }
    shown = {
        "skill": "exact" if c.skillMatch >= 1 else "related",
        "distance": round(c.distanceKm, 1),
        "rating": round(c.ratingAvg, 1),
        "reliability": round(c.reliability * 100),
        "availability": c.availability,
    }
    best = sorted((f for f in added if added[f] > 0), key=lambda f: added[f], reverse=True)[:2]
    return [{"factor": f, "value": shown[f]} for f in best]


def reason_text(items: list[dict]) -> str:
    """Plain English sentence, e.g. '4.6 rating, 1.2 km away' (FR-6.4)."""
    words = {
        "skill": lambda v: "offers this service" if v == "exact" else "offers a related service",
        "distance": lambda v: f"{v} km away",
        "rating": lambda v: f"{v} rating",
        "reliability": lambda v: f"{v}% of jobs completed",
        "availability": lambda v: "available now" if v == "available" else v,
    }
    return ", ".join(words[i["factor"]](i["value"]) for i in items)


def rank(candidates: list[Candidate], w: Weights, d_max_km: float, mean_rating: float, prior_count: float) -> list[dict]:
    """All candidates, best score first. Ties: the nearer provider first."""
    results = []
    for c in candidates:
        terms = factors(c, d_max_km, mean_rating, prior_count)
        items = reasons(c, terms, w)
        results.append({"id": c.id, "score": round(score(terms, w), 4), "reasons": items,
                        "reason": reason_text(items), "_distance": c.distanceKm})
    results.sort(key=lambda r: (-r["score"], r["_distance"]))
    for r in results:
        del r["_distance"]
    return results
