"""Search query strategies for the Issue Hunter.

General mode finds *repositories* first, then reads their open beginner
issues. GitHub's repository search can filter on stars, recent pushes and
`good-first-issues:` / `help-wanted-issues:` counts, so every repo that
comes back is popular, active, and asking for outside help. The older
approach, searching issues by label × language, could not filter on
stars at all (`stars:` is a repository qualifier; issue search treats it
as noise), so it mostly surfaced tiny personal projects.

GSoC mode still searches issues, scoped with `user:<org>` to the orgs in
the gsoc_orgs table; their stars are checked after each repo is fetched.

The hunter runs the searches sequentially (Search API limit is 30/min).
"""
from __future__ import annotations

import re
from collections.abc import Iterable, Sequence
from datetime import datetime, timedelta
from typing import NamedTuple

# Labels that signal "the maintainers want outside contributions on this issue."
BEGINNER_LABELS = (
    "good first issue",
    "help wanted",
    "beginner",
    "beginner friendly",
    "good-first-issue",
    "first-timers-only",
)

# Labels read from each discovered repo, in order. The repo search already
# guarantees the repo has issues under one of the first two.
REPO_ISSUE_LABELS = ("good first issue", "help wanted")

# Default languages we hunt for. Override via HunterConfig.
DEFAULT_LANGUAGES = (
    "python",
    "typescript",
    "javascript",
    "go",
    "rust",
)

# Languages a profile lists that aren't worth hunting by: markup, config,
# and shell glue show up in every repo and say little about skills.
NON_HUNT_LANGUAGES = frozenset({
    "css", "scss", "sass", "less", "html", "shell", "powershell", "batchfile",
    "dockerfile", "makefile", "cmake", "jupyter notebook", "procfile", "hcl",
    "nix", "tex", "vim script", "vim snippet", "mdx", "markdown", "yaml",
    "json", "toml", "starlark", "smarty", "handlebars", "ejs", "pug",
})

# Profile "frameworks" are raw dependency names. Map the ones whose GitHub
# topic differs, and drop the ones that are plumbing rather than a stack.
FRAMEWORK_TOPIC_ALIASES = {
    "next": "nextjs",
    "next.js": "nextjs",
    "vue": "vuejs",
    "scikit-learn": "scikit-learn",
    "sklearn": "scikit-learn",
    "torch": "pytorch",
    "tensorflow-cpu": "tensorflow",
    "@angular/core": "angular",
    "express": "expressjs",
    "nestjs": "nestjs",
    "@nestjs/core": "nestjs",
    "spring-boot": "spring-boot",
}
NON_TOPIC_FRAMEWORKS = frozenset({
    "react-dom", "python-dotenv", "dotenv", "postcss", "autoprefixer",
    "lucide-react", "pydantic-settings", "itsdangerous", "requests", "httpx",
    "cryptography", "psycopg", "psycopg2", "psycopg2-binary", "uvicorn",
    "typescript", "eslint", "prettier", "clsx", "tailwind-merge", "zod",
    "axios", "setuptools", "wheel", "pip", "pytest", "ruff", "black", "mypy",
    "beautifulsoup4", "lxml", "numpy", "pandas", "pyyaml", "jinja2", "click",
    "rich", "tqdm", "sqlalchemy", "alembic", "pgvector", "class-variance-authority",
})

_TOPIC_RE = re.compile(r"^[a-z0-9][a-z0-9-]{0,49}$")


class RepoQuery(NamedTuple):
    """One repository search: the query string and how to sort it."""
    q: str
    sort: str | None


def _iso_date(d: datetime) -> str:
    return d.date().isoformat()


def _language_qualifier(lang: str) -> str:
    """`language:python`, or quoted for names like "C++" / "Jupyter Notebook"."""
    if re.fullmatch(r"[A-Za-z0-9_-]+", lang):
        return f"language:{lang.lower()}"
    return f'language:"{lang}"'


def build_repo_queries(
    languages: Iterable[str] = DEFAULT_LANGUAGES,
    topics: Iterable[str] = (),
    *,
    min_stars: int = 1000,
    pushed_since_days: int = 30,
    min_beginner_issues: int = 3,
) -> list[RepoQuery]:
    """Repository searches that find active, popular repos asking for help.

    Per language, two searches:
      - repos with `good-first-issues:>=N`, most-starred first
      - repos with `help-wanted-issues:>=N`, most help-wanted first
    Per topic (from the user's frameworks), one search for repos with at
    least one good first issue, most-starred first.

    Example:
        'language:python good-first-issues:>=3 stars:>=1000
         pushed:>=2026-11-01 archived:false is:public'
    """
    cutoff = _iso_date(datetime.utcnow() - timedelta(days=pushed_since_days))
    base = f"stars:>={min_stars} pushed:>={cutoff} archived:false is:public"
    queries: list[RepoQuery] = []
    for lang in languages:
        lq = _language_qualifier(lang)
        queries.append(RepoQuery(
            f"{lq} good-first-issues:>={min_beginner_issues} {base}", "stars",
        ))
        queries.append(RepoQuery(
            f"{lq} help-wanted-issues:>={min_beginner_issues} {base}",
            "help-wanted-issues",
        ))
    for topic in topics:
        queries.append(RepoQuery(
            f"topic:{topic} good-first-issues:>=1 {base}", "stars",
        ))
    return queries


def hunt_languages(profile_languages: Sequence[str], *, limit: int = 4) -> list[str]:
    """The user's languages worth hunting by, in profile order (most used
    first), without markup/config/shell."""
    out: list[str] = []
    for lang in profile_languages:
        if not lang or lang.lower() in NON_HUNT_LANGUAGES:
            continue
        if lang.lower() not in (x.lower() for x in out):
            out.append(lang)
        if len(out) == limit:
            break
    return out


def hunt_topics(frameworks: Sequence[str], *, limit: int = 5) -> list[str]:
    """GitHub topics for the user's main frameworks (React, FastAPI, ...)."""
    out: list[str] = []
    for raw in frameworks:
        name = (raw or "").strip().lower()
        if not name or name in NON_TOPIC_FRAMEWORKS or name.startswith("@types/"):
            continue
        topic = FRAMEWORK_TOPIC_ALIASES.get(name, name)
        if not _TOPIC_RE.match(topic) or topic in out:
            continue
        out.append(topic)
        if len(out) == limit:
            break
    return out


def build_gsoc_queries(
    org_logins: Iterable[str],
    labels: Iterable[str] = BEGINNER_LABELS,
    *,
    updated_since_days: int = 60,
    min_stars: int = 10,
) -> list[str]:
    """Build GitHub-search queries scoped to specific org owners (GSoC mode).

    One query per (org, label). No language qualifier — orgs are assumed
    pre-filtered against the user's languages by the caller. Defaults are
    looser than general mode because GSoC orgs include smaller research
    projects and issues often stay open longer waiting for student
    contributors (wider recency window).

    `min_stars` is not put in the query: issue search has no stars
    qualifier. The hunter applies it once it has fetched each repo.

    Example output:
        'is:issue is:open no:assignee label:"good first issue" user:apache
         updated:>=2025-03-19'
    """
    del min_stars  # enforced by the hunter after the repo fetch
    cutoff = _iso_date(datetime.utcnow() - timedelta(days=updated_since_days))
    queries: list[str] = []
    for login in org_logins:
        if not login:
            continue
        for label in labels:
            q = (
                f'is:issue is:open no:assignee '
                f'label:"{label}" '
                f'user:{login} '
                f'updated:>={cutoff}'
            )
            queries.append(q)
    return queries
