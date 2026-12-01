"""Issue Hunter worker.

General mode (repo-first):
    1. Search GitHub for repositories in the hunt's languages/topics that
       are popular (stars), active (recent push), and asking for help
       (good-first-issues / help-wanted-issues counts)
    2. Keep the healthy ones (stars, not archived, not a fork)
    3. Read each repo's open, unassigned beginner issues (core API)
    4. Skip stale or crowded issues
    5. Estimate difficulty, persist repo + issue, embed (batched at end)

GSoC mode searches issues scoped to the GSoC orgs (`user:<org>`), then
fetches each repo and applies the same repo gate.

This is a stand-alone worker — no FastAPI dependency. It runs as a script
or from the admin endpoint.
"""
from __future__ import annotations

from datetime import UTC, datetime, timedelta
from typing import Any

import structlog
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.agents.hunter.difficulty import estimate_difficulty
from app.agents.hunter.health import (
    is_recent_enough,
    repo_health_score,
)
from app.agents.hunter.queries import (
    REPO_ISSUE_LABELS,
    build_gsoc_queries,
    build_repo_queries,
    hunt_languages,
    hunt_topics,
)
from app.agents.hunter.schemas import HunterConfig, HuntStats, IssueCandidate
from app.db.models import Issue, Repo
from app.db.vector import insert_vector
from app.gsoc.queries import find_orgs_for_languages, list_active_orgs
from app.tools.github import GitHubClient
from app.tools.github.models import Issue as GHIssue
from app.tools.github.models import Repo as GHRepo

log = structlog.get_logger(__name__)

EMBED_BATCH_SIZE = 32
REPO_HEALTH_THRESHOLD = 0.30
# Beginner issues older than this are usually stale even if a bot touched them.
MAX_ISSUE_AGE_DAYS = 365


# ---------------------------------------------------------------------------
# Embedding text construction
# ---------------------------------------------------------------------------

def issue_embed_text(title: str, body: str | None, labels: list[str]) -> str:
    """Compact text representation an embedding model can score."""
    parts = [f"TITLE: {title}"]
    if labels:
        parts.append(f"LABELS: {', '.join(labels)}")
    if body:
        # Cap body to ~2000 chars; embeddings care about semantics, not volume.
        snippet = body.strip()[:2000]
        parts.append(f"BODY: {snippet}")
    return "\n".join(parts)


# ---------------------------------------------------------------------------
# Persistence
# ---------------------------------------------------------------------------

def upsert_repo(session: Session, gh_repo: GHRepo) -> Repo:
    """Insert or update a repo row from a GitHub API model."""
    existing = session.execute(
        select(Repo).where(Repo.id == gh_repo.id)
    ).scalar_one_or_none()

    fields: dict[str, Any] = {
        "id": gh_repo.id,
        "full_name": gh_repo.full_name,
        "name": gh_repo.name,
        "description": gh_repo.description,
        "language": gh_repo.language,
        "stargazers_count": gh_repo.stargazers_count,
        "forks_count": gh_repo.forks_count,
        "open_issues_count": gh_repo.open_issues_count,
        "archived": gh_repo.archived,
        "fork": gh_repo.fork,
        "pushed_at": gh_repo.pushed_at,
        "default_branch": gh_repo.default_branch,
        "html_url": gh_repo.html_url,
        "topics": gh_repo.topics,
        "health_score": repo_health_score(
            stars=gh_repo.stargazers_count,
            pushed_at=gh_repo.pushed_at,
            open_issues_count=gh_repo.open_issues_count,
            forks_count=gh_repo.forks_count,
            archived=gh_repo.archived,
        ),
    }

    if existing is None:
        existing = Repo(**fields)
        session.add(existing)
    else:
        for k, v in fields.items():
            if k != "id":
                setattr(existing, k, v)
    session.flush()
    return existing


def upsert_issue(
    session: Session,
    repo_id: int,
    gh_issue: GHIssue,
    *,
    difficulty: str | None,
) -> Issue:
    existing = session.execute(
        select(Issue).where(Issue.id == gh_issue.id)
    ).scalar_one_or_none()

    fields: dict[str, Any] = {
        "id": gh_issue.id,
        "repo_id": repo_id,
        "number": gh_issue.number,
        "title": gh_issue.title,
        "body": gh_issue.body,
        "state": gh_issue.state,
        "labels": [lbl.name for lbl in gh_issue.labels],
        "comments_count": gh_issue.comments,
        "html_url": gh_issue.html_url,
        "issue_created_at": gh_issue.created_at,
        "issue_updated_at": gh_issue.updated_at,
        "difficulty": difficulty,
    }

    if existing is None:
        existing = Issue(**fields)
        session.add(existing)
    else:
        for k, v in fields.items():
            if k != "id":
                setattr(existing, k, v)
    session.flush()
    return existing


def candidate_from_search_issue(
    gh_issue: GHIssue, repo_full_name: str | None = None,
) -> IssueCandidate | None:
    """Convert a GitHub Issue into our internal candidate type.

    `repo_full_name` is for issues listed from a known repo; otherwise it
    comes from the search result's repository_url. Returns None if there's
    no repo to attach it to.
    """
    repo = repo_full_name or gh_issue.repo_full_name
    if not repo:
        return None
    return IssueCandidate(
        repo_full_name=repo,
        comments=gh_issue.comments,
        issue_number=gh_issue.number,
        issue_id=gh_issue.id,
        title=gh_issue.title,
        body=gh_issue.body,
        labels=[lbl.name for lbl in gh_issue.labels],
        html_url=gh_issue.html_url,
        issue_created_at=gh_issue.created_at,
        issue_updated_at=gh_issue.updated_at,
    )


# ---------------------------------------------------------------------------
# GSoC mode helpers
# ---------------------------------------------------------------------------

# Upper bound on orgs we'll query. With ~6 labels per org, this keeps the
# total query count under GitHub's 30 searches/minute comfortably.
GSOC_MAX_ORGS = 25


def _resolve_gsoc_org_logins(session: Session, cfg: HunterConfig) -> list[str]:
    """Pick GSoC org github_logins to scope the hunt against.

    If the config has user languages, narrow to orgs whose primary_languages
    overlap. Otherwise return all active orgs. Orgs without a github_login
    (e.g., R Project) can't be queried by GitHub Search, so they're dropped.
    """
    if cfg.languages:
        orgs = find_orgs_for_languages(
            session,
            cfg.languages,
            recent_years=cfg.gsoc_recent_years,
            limit=GSOC_MAX_ORGS,
        )
    else:
        orgs = list_active_orgs(
            session,
            recent_years=cfg.gsoc_recent_years,
            limit=GSOC_MAX_ORGS,
        )
    return [o.github_login for o in orgs if o.github_login]


# ---------------------------------------------------------------------------
# Error bookkeeping
# ---------------------------------------------------------------------------

MAX_ERROR_SAMPLES = 3


def note_error(stats: HuntStats | None, error: Exception) -> None:
    """Count a failed GitHub call and keep a short sample of the message."""
    if stats is None:
        return
    stats.errors += 1
    msg = f"{type(error).__name__}: {error}"[:200]
    if msg not in stats.error_samples and len(stats.error_samples) < MAX_ERROR_SAMPLES:
        stats.error_samples.append(msg)


# ---------------------------------------------------------------------------
# Repo gate
# ---------------------------------------------------------------------------

def repo_passes_gate(gh_repo: GHRepo, cfg: HunterConfig) -> bool:
    """Popular enough and a real project (not an archive or a fork). The
    health score (which includes recent activity) is checked after upsert."""
    if gh_repo.archived or gh_repo.fork:
        return False
    return gh_repo.stargazers_count >= cfg.min_stars


def issue_is_workable(
    issue: GHIssue, cfg: HunterConfig, *, now: datetime | None = None,
) -> bool:
    """Open, recently touched, not ancient, and not a crowded thread."""
    now = now or datetime.now(UTC)

    def aware(dt: datetime) -> datetime:
        return dt if dt.tzinfo is not None else dt.replace(tzinfo=UTC)

    if issue.state != "open" or issue.is_pull_request:
        return False
    if issue.comments > cfg.max_issue_comments:
        return False
    if now - aware(issue.updated_at) > timedelta(days=cfg.updated_since_days):
        return False
    return now - aware(issue.created_at) <= timedelta(days=MAX_ISSUE_AGE_DAYS)


# ---------------------------------------------------------------------------
# Profile-driven config
# ---------------------------------------------------------------------------

def config_for_profile(
    languages: list[str], frameworks: list[str], **overrides: Any,
) -> HunterConfig:
    """A general-mode HunterConfig aimed at one user's stack: their main
    programming languages, and their frameworks as GitHub topics. Falls
    back to the default languages when the profile has none worth hunting."""
    langs = hunt_languages(languages)
    kwargs: dict[str, Any] = {"mode": "general", "topics": hunt_topics(frameworks)}
    if langs:
        kwargs["languages"] = langs
    kwargs.update(overrides)
    return HunterConfig(**kwargs)


# ---------------------------------------------------------------------------
# General mode: repos first, then their issues
# ---------------------------------------------------------------------------

async def discover_repos(
    gh: GitHubClient, cfg: HunterConfig, stats: HuntStats | None = None,
) -> tuple[list[GHRepo], int]:
    """Run the repository searches; return gated, deduped repos plus the
    number of searches run."""
    queries = build_repo_queries(
        languages=cfg.languages,
        topics=cfg.topics,
        min_stars=cfg.min_stars,
        pushed_since_days=cfg.repo_pushed_since_days,
        min_beginner_issues=cfg.min_beginner_issues,
    )
    per_query: list[list[GHRepo]] = []
    for rq in queries:
        try:
            result = await gh.search_repos(
                rq.q, sort=rq.sort, per_page=min(100, cfg.repos_per_query),
            )
        except Exception as e:
            log.warning("repo_search_failed", query=rq.q, error=str(e))
            note_error(stats, e)
            per_query.append([])
            continue
        per_query.append([r for r in result.items if repo_passes_gate(r, cfg)])

    # Round-robin across the searches so one language or topic can't fill
    # the whole repo budget with its top results.
    seen: set[int] = set()
    repos: list[GHRepo] = []
    depth = max((len(items) for items in per_query), default=0)
    for i in range(depth):
        for items in per_query:
            if i < len(items) and items[i].id not in seen:
                seen.add(items[i].id)
                repos.append(items[i])
    return repos[: cfg.max_repos], len(queries)


async def collect_repo_issues(
    gh: GitHubClient, gh_repo: GHRepo, cfg: HunterConfig,
    stats: HuntStats | None = None,
) -> list[IssueCandidate]:
    """Up to `issues_per_repo` workable beginner issues from one repo:
    open, unassigned, recently active, not crowded."""
    out: list[IssueCandidate] = []
    seen: set[int] = set()
    for label in REPO_ISSUE_LABELS:
        if len(out) >= cfg.issues_per_repo:
            break
        try:
            issues = await gh.list_repo_issues(
                gh_repo.full_name, labels=label, per_page=20,
            )
        except Exception as e:
            log.warning(
                "repo_issues_failed", repo=gh_repo.full_name, label=label, error=str(e),
            )
            note_error(stats, e)
            continue
        for issue in issues:
            if issue.id in seen or not issue_is_workable(issue, cfg):
                continue
            cand = candidate_from_search_issue(issue, gh_repo.full_name)
            if cand is None:
                continue
            seen.add(issue.id)
            out.append(cand)
            if len(out) >= cfg.issues_per_repo:
                break
    return out


async def _gather_general(
    gh: GitHubClient, session: Session, cfg: HunterConfig, stats: HuntStats,
) -> list[tuple[IssueCandidate, Repo]]:
    repos, query_count = await discover_repos(gh, cfg, stats)
    stats.queries_executed = query_count
    log.info("hunt_repos_discovered", count=len(repos))

    kept: list[tuple[IssueCandidate, Repo]] = []
    for gh_repo in repos:
        if len(kept) >= cfg.max_total_issues:
            break
        repo_row = upsert_repo(session, gh_repo)
        if (repo_row.health_score or 0.0) < REPO_HEALTH_THRESHOLD:
            continue
        for cand in await collect_repo_issues(gh, gh_repo, cfg, stats):
            stats.issues_seen += 1
            kept.append((cand, repo_row))
            if len(kept) >= cfg.max_total_issues:
                break
    return kept


# ---------------------------------------------------------------------------
# GSoC mode: issue search scoped to orgs
# ---------------------------------------------------------------------------

async def collect_candidates(
    gh: GitHubClient,
    config: HunterConfig,
    *,
    gsoc_org_logins: list[str] | None = None,
    stats: HuntStats | None = None,
) -> tuple[list[IssueCandidate], int]:
    """Run the org-scoped issue searches (GSoC mode); return deduped
    candidates + total query count."""
    queries = build_gsoc_queries(
        org_logins=gsoc_org_logins or [],
        labels=config.labels,
        updated_since_days=config.updated_since_days,
        min_stars=config.min_stars,
    )

    seen_ids: set[int] = set()
    candidates: list[IssueCandidate] = []

    for query in queries:
        if len(candidates) >= config.max_total_issues:
            break
        try:
            result = await gh.search_issues(
                query, per_page=min(100, config.max_issues_per_query)
            )
        except Exception as e:
            log.warning("search_failed", query=query, error=str(e))
            note_error(stats, e)
            continue

        for issue in result.items:
            cand = candidate_from_search_issue(issue)
            if cand is None or cand.issue_id in seen_ids:
                continue
            if not is_recent_enough(issue_created_at=cand.issue_created_at):
                continue
            seen_ids.add(cand.issue_id)
            candidates.append(cand)
            if len(candidates) >= config.max_total_issues:
                break

    return candidates, len(queries)


async def _gather_gsoc(
    gh: GitHubClient, session: Session, cfg: HunterConfig, stats: HuntStats,
) -> list[tuple[IssueCandidate, Repo]]:
    gsoc_org_logins = _resolve_gsoc_org_logins(session, cfg)
    log.info("hunt_gsoc_mode", org_count=len(gsoc_org_logins))
    if not gsoc_org_logins:
        log.warning(
            "hunt_gsoc_no_orgs_resolved",
            hint="run `python -m app.db seed-gsoc` and/or `scrape-gsoc`",
        )

    candidates, query_count = await collect_candidates(
        gh, cfg, gsoc_org_logins=gsoc_org_logins, stats=stats,
    )
    stats.queries_executed = query_count
    stats.issues_seen = len(candidates)
    log.info("hunt_candidates_collected", count=len(candidates))

    # Group candidates by repo so we fetch each repo's metadata only once.
    repos_by_name: dict[str, GHRepo] = {}
    kept: list[tuple[IssueCandidate, Repo]] = []

    for cand in candidates:
        if cand.repo_full_name not in repos_by_name:
            try:
                gh_repo = await gh.get_repo(cand.repo_full_name)
            except Exception as e:
                log.warning(
                    "repo_fetch_failed", repo=cand.repo_full_name, error=str(e)
                )
                stats.errors += 1
                continue
            repos_by_name[cand.repo_full_name] = gh_repo
        gh_repo = repos_by_name[cand.repo_full_name]
        if not repo_passes_gate(gh_repo, cfg):
            continue

        repo_row = upsert_repo(session, gh_repo)
        if (repo_row.health_score or 0.0) < REPO_HEALTH_THRESHOLD:
            continue
        kept.append((cand, repo_row))
    return kept


# ---------------------------------------------------------------------------
# Top-level orchestration
# ---------------------------------------------------------------------------

async def hunt(
    *,
    gh: GitHubClient,
    router,
    embedder,  # VoyageClient or any object exposing async embed([...])
    session: Session,
    config: HunterConfig | None = None,
) -> HuntStats:
    cfg = config or HunterConfig()
    stats = HuntStats(started_at=datetime.now(UTC).replace(tzinfo=None))

    log.info("hunt_starting", config=cfg.model_dump())

    if cfg.mode == "gsoc":
        kept = await _gather_gsoc(gh, session, cfg, stats)
    else:
        kept = await _gather_general(gh, session, cfg, stats)
    stats.issues_kept = len(kept)

    # Difficulty + persist issue
    persisted_issues: list[tuple[Issue, IssueCandidate]] = []
    for cand, repo_row in kept:
        difficulty: str | None = None
        if cfg.enable_difficulty_llm:
            try:
                difficulty = estimate_difficulty(
                    router,
                    title=cand.title,
                    body=cand.body,
                    labels=cand.labels,
                    session=session,
                )
                stats.difficulty_calls += 1
            except Exception as e:
                log.warning("difficulty_failed", issue_id=cand.issue_id, error=str(e))
                stats.errors += 1
                difficulty = None

        # Build a synthetic GHIssue for upsert (search results don't return all fields)
        gh_issue_full = GHIssue(
            id=cand.issue_id,
            number=cand.issue_number,
            title=cand.title,
            body=cand.body,
            state="open",
            labels=[{"name": lbl} for lbl in cand.labels],
            comments=cand.comments,
            html_url=cand.html_url,
            created_at=cand.issue_created_at,
            updated_at=cand.issue_updated_at,
        )
        issue_row = upsert_issue(
            session, repo_row.id, gh_issue_full, difficulty=difficulty
        )
        persisted_issues.append((issue_row, cand))
        stats.issues_persisted += 1

    session.commit()

    # Embeddings, in batches, so one failed batch doesn't lose the rest.
    if cfg.enable_embeddings and persisted_issues:
        for start in range(0, len(persisted_issues), EMBED_BATCH_SIZE):
            batch = persisted_issues[start : start + EMBED_BATCH_SIZE]
            texts = [issue_embed_text(c.title, c.body, c.labels) for _, c in batch]
            try:
                result = await embedder.embed(texts, input_type="document")
                for (issue_row, _), vector in zip(
                    batch, result.embeddings, strict=True
                ):
                    insert_vector(session, "issues_vec", issue_row.id, vector)
                    stats.embeddings_generated += 1
                session.commit()
            except Exception as e:
                log.warning("embedding_failed", count=len(texts), error=str(e))
                stats.errors += 1
                session.rollback()

    stats.finished_at = datetime.now(UTC).replace(tzinfo=None)
    log.info(
        "hunt_finished",
        queries=stats.queries_executed,
        kept=stats.issues_kept,
        persisted=stats.issues_persisted,
        embedded=stats.embeddings_generated,
        errors=stats.errors,
        duration_s=stats.duration_seconds,
    )
    return stats
