"""Pure scoring functions for the Triager.

We split scoring out of the orchestration so it's deterministic, easy to
test, and explainable (each component is logged).

All inputs are normalized to [0, 1] before weighting. sqlite-vec returns
cosine *distance* in [0, 2]; we convert it to similarity via 1 - d/2.
"""
from __future__ import annotations

import math
from collections.abc import Sequence
from datetime import UTC, datetime
from typing import Literal

DifficultyPref = Literal["any", "easy", "medium", "hard"]


def distance_to_similarity(distance: float) -> float:
    """Convert sqlite-vec cosine distance to similarity in [0, 1].

    sqlite-vec returns distance in [0, 2] (0 = identical, 2 = opposite).
    Clamp defensively.
    """
    sim = 1.0 - (distance / 2.0)
    return max(0.0, min(1.0, sim))


VectorMetric = Literal["l2", "cosine"]

# Cosine similarity between a profile summary and an issue's text sits in
# a narrow band whose position depends on the embedder (MiniLM: about
# -0.05..0.4; Voyage runs higher). So the band is taken from each ranking's
# own candidate pool (see `pool_band`) and stretched onto [0, 1].
BAND_LOW_PERCENTILE = 0.10

# How much of the skill score comes from the repo's language matching the
# user's; the rest is semantic similarity.
LANGUAGE_SHARE = 0.35


def cosine_from_distance(distance: float, metric: VectorMetric) -> float:
    """Cosine similarity from a vector-search distance.

    sqlite-vec's vec0 default is L2; for unit vectors (both embedders
    normalize) L2 squared = 2 - 2*cos. pgvector's `<=>` is cosine
    distance, 1 - cos.
    """
    cos = 1.0 - distance * distance / 2.0 if metric == "l2" else 1.0 - distance
    return max(-1.0, min(1.0, cos))


def pool_band(cosines: Sequence[float]) -> tuple[float, float]:
    """(low, high) for `semantic_fit`: the pool's 10th percentile and its
    best similarity."""
    if not cosines:
        return (0.0, 1.0)
    ordered = sorted(cosines)
    low = ordered[int(BAND_LOW_PERCENTILE * (len(ordered) - 1))]
    return (low, ordered[-1])


def semantic_fit(cos: float, band: tuple[float, float]) -> float:
    """Where `cos` sits in the pool's band, on [0, 1]."""
    low, high = band
    if high - low < 1e-6:
        return 1.0
    return round(max(0.0, min(1.0, (cos - low) / (high - low))), 4)


def language_fit(repo_language: str | None, user_languages: Sequence[str]) -> float:
    """1.0 if the repo's main language is one of the user's top three,
    0.75 if it's elsewhere in their profile, 0.5 when unknown, else 0.15."""
    if not repo_language:
        return 0.5
    ranked = [lang.lower() for lang in user_languages if lang]
    lang = repo_language.lower()
    if lang in ranked[:3]:
        return 1.0
    if lang in ranked:
        return 0.75
    return 0.15


def skill_score(semantic: float, language: float) -> float:
    """Blend semantic similarity with language fit, in [0, 1]."""
    return round((1.0 - LANGUAGE_SHARE) * semantic + LANGUAGE_SHARE * language, 4)


def freshness_score(updated_at: datetime, *, now: datetime | None = None) -> float:
    """30-day half-life exponential decay."""
    now = now or datetime.now(UTC)
    if updated_at.tzinfo is None:
        updated_at = updated_at.replace(tzinfo=UTC)
    days = max(0.0, (now - updated_at).total_seconds() / 86400)
    return round(math.exp(-days / 30.0), 4)


def impact_score(stars: int) -> float:
    """log10-scaled stars, capped at 100k = 1.0."""
    return round(min(1.0, math.log10(max(stars, 1)) / 5.0), 4)


def difficulty_match_score(
    issue_difficulty: str | None,
    preference: DifficultyPref,
) -> float:
    """How well the issue's difficulty matches the user's preference."""
    if preference == "any" or issue_difficulty is None:
        return 0.7  # neutral score when ambiguous
    if issue_difficulty == preference:
        return 1.0
    # Adjacent difficulties get half credit; opposite gets a quarter
    ladder = {"easy": 0, "medium": 1, "hard": 2}
    if issue_difficulty not in ladder or preference not in ladder:
        return 0.5
    diff = abs(ladder[issue_difficulty] - ladder[preference])
    return {1: 0.5, 2: 0.25}.get(diff, 0.0)


def combine(
    *,
    skill: float,
    repo_health: float,
    freshness: float,
    difficulty: float,
    impact: float,
    weights,
) -> float:
    """Apply weights and clamp to [0, 1]."""
    w = weights.normalized()
    score = (
        w.skill_match * skill
        + w.repo_health * repo_health
        + w.freshness * freshness
        + w.difficulty_match * difficulty
        + w.impact * impact
    )
    return round(min(1.0, max(0.0, score)), 4)
