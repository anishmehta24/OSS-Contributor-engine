"""Pydantic schemas for the Issue Hunter."""
from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.agents.hunter.queries import BEGINNER_LABELS, DEFAULT_LANGUAGES

Difficulty = Literal["easy", "medium", "hard"]
HuntMode = Literal["general", "gsoc"]


class HunterConfig(BaseModel):
    model_config = ConfigDict(extra="ignore")

    mode: HuntMode = "general"
    languages: list[str] = Field(default_factory=lambda: list(DEFAULT_LANGUAGES))
    # General mode: GitHub topics (from the user's frameworks) searched on
    # top of the languages.
    topics: list[str] = Field(default_factory=list)
    # GSoC mode searches issues with these labels. General mode reads
    # REPO_ISSUE_LABELS from each discovered repo instead.
    labels: list[str] = Field(default_factory=lambda: list(BEGINNER_LABELS))
    # Issues not updated in this many days are skipped.
    updated_since_days: int = 30
    # Repos below this many stars are skipped. Defaults to 1000 in general
    # mode and 10 in GSoC mode (some orgs are small research groups).
    min_stars: int = 1000
    max_issues_per_query: int = 20
    max_total_issues: int = 200
    # General mode (repo-first discovery).
    repo_pushed_since_days: int = 30   # repo must have a commit this recent
    min_beginner_issues: int = 3       # good-first / help-wanted issues the repo has
    repos_per_query: int = 10
    max_repos: int = 40
    issues_per_repo: int = 4
    max_issue_comments: int = 15       # busier threads are usually claimed
    enable_difficulty_llm: bool = True
    enable_embeddings: bool = True
    # GSoC mode only — how many recent years count as "active" when
    # selecting orgs from the gsoc_orgs table.
    gsoc_recent_years: int = 3

    @model_validator(mode="after")
    def _gsoc_star_floor(self) -> HunterConfig:
        if self.mode == "gsoc" and "min_stars" not in self.model_fields_set:
            self.min_stars = 10
        return self


class IssueCandidate(BaseModel):
    """Lightweight handle for an issue we're about to process."""
    model_config = ConfigDict(extra="ignore")

    repo_full_name: str
    issue_number: int
    issue_id: int
    title: str
    body: str | None
    labels: list[str]
    html_url: str
    issue_created_at: datetime
    issue_updated_at: datetime
    comments: int = 0


class HuntStats(BaseModel):
    """Reported by the hunter at the end of a run."""
    model_config = ConfigDict(extra="ignore")

    queries_executed: int = 0
    issues_seen: int = 0
    issues_kept: int = 0
    issues_persisted: int = 0
    embeddings_generated: int = 0
    difficulty_calls: int = 0
    errors: int = 0
    # First few distinct error messages, so a hunt that found nothing says
    # why (expired token, rate limit) in the admin response.
    error_samples: list[str] = Field(default_factory=list)
    started_at: datetime
    finished_at: datetime | None = None

    @property
    def duration_seconds(self) -> float:
        if self.finished_at is None:
            return 0.0
        return (self.finished_at - self.started_at).total_seconds()
