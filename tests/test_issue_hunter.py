"""End-to-end Issue Hunter tests with mocked GitHub, LLM, and Voyage."""
from __future__ import annotations

from datetime import UTC, datetime, timedelta
from types import SimpleNamespace
from unittest.mock import AsyncMock

import pytest
from sqlalchemy import text

from app.agents.hunter.queries import hunt_languages, hunt_topics
from app.agents.hunter.schemas import HunterConfig
from app.db.session import VEC_DIM
from app.tools.github.models import (
    Issue as GHIssue,
)
from app.tools.github.models import (
    IssueLabel,
    SearchResult,
)
from app.tools.github.models import (
    Repo as GHRepo,
)
from app.workers.issue_hunter import (
    candidate_from_search_issue,
    config_for_profile,
    hunt,
    issue_embed_text,
    upsert_issue,
    upsert_repo,
)

NOW = datetime.now(UTC).replace(tzinfo=None)


# ---------------------------------------------------------------------------
# Pure helper tests
# ---------------------------------------------------------------------------

@pytest.mark.unit
def test_issue_embed_text_includes_title_labels_body():
    text_blob = issue_embed_text("Fix bug", "Long body here", ["bug", "good first issue"])
    assert "TITLE: Fix bug" in text_blob
    assert "LABELS: bug, good first issue" in text_blob
    assert "BODY: Long body here" in text_blob


@pytest.mark.unit
def test_issue_embed_text_handles_missing_body():
    assert "BODY:" not in issue_embed_text("Fix bug", None, [])


@pytest.mark.unit
def test_candidate_from_search_issue_extracts_repo():
    gh_issue = GHIssue(
        id=1, number=10, title="x", state="open",
        html_url="https://...",
        created_at=NOW, updated_at=NOW,
        repository_url="https://api.github.com/repos/foo/bar",
        labels=[IssueLabel(name="bug")],
    )
    cand = candidate_from_search_issue(gh_issue)
    assert cand is not None
    assert cand.repo_full_name == "foo/bar"
    assert cand.labels == ["bug"]


@pytest.mark.unit
def test_candidate_from_search_issue_returns_none_without_repo_url():
    gh_issue = GHIssue(
        id=1, number=1, title="x", state="open",
        html_url="https://...", created_at=NOW, updated_at=NOW,
    )
    assert candidate_from_search_issue(gh_issue) is None


# ---------------------------------------------------------------------------
# Persistence helpers
# ---------------------------------------------------------------------------

def _make_gh_repo(*, id_: int = 1, full: str = "foo/bar", stars: int = 500,
                  pushed_days_ago: int = 5, archived: bool = False) -> GHRepo:
    return GHRepo(
        id=id_, full_name=full, name=full.split("/", 1)[1],
        description="x", language="Python",
        stargazers_count=stars,
        forks_count=50,
        open_issues_count=20,
        archived=archived, fork=False,
        pushed_at=NOW - timedelta(days=pushed_days_ago),
        default_branch="main",
        html_url=f"https://github.com/{full}",
        topics=[],
    )


@pytest.mark.unit
def test_upsert_repo_creates_then_updates(session):
    repo_a = _make_gh_repo(stars=100, pushed_days_ago=10)
    row_a = upsert_repo(session, repo_a)
    session.commit()
    assert row_a.stargazers_count == 100
    initial_score = row_a.health_score

    # Same id, new stats → update
    repo_b = _make_gh_repo(stars=500, pushed_days_ago=1)
    row_b = upsert_repo(session, repo_b)
    session.commit()
    assert row_b.id == row_a.id  # same row
    assert row_b.stargazers_count == 500
    assert row_b.health_score >= initial_score  # better stars+recency → higher score


@pytest.mark.unit
def test_upsert_issue_creates_with_difficulty(session):
    repo = _make_gh_repo()
    repo_row = upsert_repo(session, repo)
    session.commit()
    gh_issue = GHIssue(
        id=42, number=7, title="t", state="open",
        labels=[IssueLabel(name="bug")],
        html_url="https://...",
        created_at=NOW, updated_at=NOW,
    )
    row = upsert_issue(session, repo_row.id, gh_issue, difficulty="easy")
    session.commit()
    assert row.difficulty == "easy"
    assert row.labels == ["bug"]


# ---------------------------------------------------------------------------
# End-to-end hunt() with mocks (general mode: repos first, then issues)
# ---------------------------------------------------------------------------

def _issue(id_: int, repo_full: str, *, labels=("good first issue",), comments: int = 0,
           updated_days_ago: int = 1, created_days_ago: int = 5,
           pull_request: bool = False) -> GHIssue:
    return GHIssue(
        id=id_, number=id_, title=f"Issue {id_}", body="Some body", state="open",
        labels=[IssueLabel(name=name) for name in labels],
        comments=comments,
        html_url=f"https://github.com/{repo_full}/issues/{id_}",
        created_at=NOW - timedelta(days=created_days_ago),
        updated_at=NOW - timedelta(days=updated_days_ago),
        repository_url=f"https://api.github.com/repos/{repo_full}",
        pull_request={"url": "x"} if pull_request else None,
    )


class _FakeGH:
    """search_repos returns `repos_by_query_word` hits for any query that
    contains the word; list_repo_issues returns `issues[repo][label]`."""

    def __init__(
        self,
        *,
        repos: list[GHRepo],
        issues: dict[str, dict[str, list[GHIssue]]],
    ):
        self.repo_queries: list[tuple[str, str | None]] = []
        self.issue_calls: list[tuple[str, str | None]] = []

        async def _search_repos(query, *, sort=None, order="desc", per_page=30, page=1):
            self.repo_queries.append((query, sort))
            return SearchResult[GHRepo](
                total_count=len(repos), incomplete_results=False, items=repos[:per_page],
            )

        async def _list_repo_issues(full_name, *, labels=None, assignee="none",
                                    state="open", sort="updated", per_page=30):
            self.issue_calls.append((full_name, labels))
            return [
                i for i in issues.get(full_name, {}).get(labels or "", [])
                if not i.is_pull_request
            ]

        self.search_repos = AsyncMock(side_effect=_search_repos)
        self.list_repo_issues = AsyncMock(side_effect=_list_repo_issues)
        self.search_issues = AsyncMock(side_effect=AssertionError("general mode must not search issues"))


class _FakeRouter:
    def __init__(self, response_json: str):
        self._json = response_json
        self.call_count = 0
        self.model_list = [{"litellm_params": {"model": "gemini/gemini-2.5-flash"}}]

    def completion(self, **_):
        self.call_count += 1
        return SimpleNamespace(
            choices=[SimpleNamespace(message=SimpleNamespace(content=self._json))],
            model="gemini/gemini-2.5-flash",
            usage=SimpleNamespace(prompt_tokens=30, completion_tokens=10),
            _hidden_params={"response_cost": 0.0001},
        )


class _FakeVoyage:
    def __init__(self):
        self.embed = AsyncMock(side_effect=self._embed)
        self.embed_called_with: list[list[str]] = []

    async def _embed(self, texts, *, input_type="document"):
        self.embed_called_with.append(list(texts))
        return SimpleNamespace(
            embeddings=[[float(i % 10) / 10.0] * VEC_DIM for i in range(len(texts))],
            model="voyage-3-large",
            total_tokens=len(texts) * 10,
        )


def _config(**kw) -> HunterConfig:
    base = dict(languages=["python"], topics=[], max_total_issues=50)
    base.update(kw)
    return HunterConfig(**base)


@pytest.mark.unit
async def test_hunt_end_to_end_persists_issues_and_vectors(session):
    repos = [
        _make_gh_repo(id_=10, full="acme/web", stars=5000, pushed_days_ago=1),
        _make_gh_repo(id_=11, full="acme/api", stars=1200, pushed_days_ago=3),
    ]
    issues = {
        "acme/web": {"good first issue": [_issue(1001, "acme/web")]},
        "acme/api": {"help wanted": [_issue(2002, "acme/api", labels=("help wanted",))]},
    }
    gh = _FakeGH(repos=repos, issues=issues)
    router = _FakeRouter('{"difficulty": "medium", "reason": "x"}')
    voyage = _FakeVoyage()

    stats = await hunt(
        gh=gh, router=router, embedder=voyage, session=session, config=_config(),
    )

    # One language -> a good-first-issues search and a help-wanted search.
    assert stats.queries_executed == 2
    assert stats.issues_seen == 2
    assert stats.issues_kept == 2
    assert stats.issues_persisted == 2
    assert stats.embeddings_generated == 2
    # Only the help-wanted issue needed the LLM; the label decides the other.
    assert router.call_count == 1

    assert session.execute(text("SELECT COUNT(*) FROM issues")).scalar() == 2
    assert session.execute(text("SELECT COUNT(*) FROM repos")).scalar() == 2
    assert session.execute(text("SELECT COUNT(*) FROM issues_vec")).scalar() == 2


@pytest.mark.unit
async def test_hunt_repo_queries_filter_on_stars_activity_and_beginner_issues(session):
    gh = _FakeGH(repos=[], issues={})
    await hunt(
        gh=gh, router=_FakeRouter("{}"), embedder=_FakeVoyage(), session=session,
        config=_config(languages=["python", "C++"], topics=["fastapi"], min_stars=2000),
    )
    queries = [q for q, _ in gh.repo_queries]
    assert len(queries) == 5  # 2 per language + 1 per topic
    assert all("stars:>=2000" in q and "pushed:>=" in q and "archived:false" in q
               for q in queries)
    assert "good-first-issues:>=3" in queries[0]
    assert "help-wanted-issues:>=3" in queries[1]
    assert 'language:"C++"' in queries[2]
    assert "topic:fastapi" in queries[4]
    assert [s for _, s in gh.repo_queries][:2] == ["stars", "help-wanted-issues"]


@pytest.mark.unit
async def test_hunt_skips_small_forked_and_archived_repos(session):
    small = _make_gh_repo(id_=20, full="tiny/repo", stars=40)
    archived = _make_gh_repo(id_=21, full="dead/repo", stars=9000, archived=True)
    forked = _make_gh_repo(id_=22, full="fork/repo", stars=9000)
    forked.fork = True
    issues = {
        full: {"good first issue": [_issue(3000 + n, full)]}
        for n, full in enumerate(["tiny/repo", "dead/repo", "fork/repo"])
    }
    gh = _FakeGH(repos=[small, archived, forked], issues=issues)
    stats = await hunt(
        gh=gh, router=_FakeRouter("{}"), embedder=_FakeVoyage(), session=session,
        config=_config(),
    )
    assert stats.issues_seen == 0
    assert stats.issues_persisted == 0
    assert gh.issue_calls == []  # never even listed their issues


@pytest.mark.unit
async def test_hunt_skips_pull_requests_crowded_and_stale_issues(session):
    repo = _make_gh_repo(id_=30, full="acme/lib", stars=3000)
    issues = {
        "acme/lib": {
            "good first issue": [
                _issue(1, "acme/lib", pull_request=True),
                _issue(2, "acme/lib", comments=40),
                _issue(3, "acme/lib", updated_days_ago=90),
                _issue(4, "acme/lib", created_days_ago=800),
                _issue(5, "acme/lib"),
            ],
        },
    }
    gh = _FakeGH(repos=[repo], issues=issues)
    stats = await hunt(
        gh=gh, router=_FakeRouter("{}"), embedder=_FakeVoyage(), session=session,
        config=_config(),
    )
    assert stats.issues_persisted == 1
    ids = [r[0] for r in session.execute(text("SELECT id FROM issues")).all()]
    assert ids == [5]


@pytest.mark.unit
async def test_hunt_caps_issues_per_repo_and_dedupes_across_labels(session):
    repo = _make_gh_repo(id_=40, full="acme/big", stars=50000)
    shared = _issue(7, "acme/big", labels=("good first issue", "help wanted"))
    issues = {
        "acme/big": {
            "good first issue": [shared, _issue(8, "acme/big")],
            "help wanted": [shared, *[_issue(100 + n, "acme/big") for n in range(10)]],
        },
    }
    gh = _FakeGH(repos=[repo], issues=issues)
    stats = await hunt(
        gh=gh, router=_FakeRouter("{}"), embedder=_FakeVoyage(), session=session,
        config=_config(issues_per_repo=4),
    )
    assert stats.issues_persisted == 4
    ids = {r[0] for r in session.execute(text("SELECT id FROM issues")).all()}
    assert {7, 8} <= ids


@pytest.mark.unit
async def test_hunt_works_with_embeddings_disabled(session):
    repo = _make_gh_repo(id_=50, full="a/b", stars=2000)
    gh = _FakeGH(repos=[repo], issues={"a/b": {"good first issue": [_issue(5005, "a/b")]}})
    voyage = _FakeVoyage()
    stats = await hunt(
        gh=gh, router=_FakeRouter("{}"), embedder=voyage, session=session,
        config=_config(enable_embeddings=False),
    )
    assert stats.issues_persisted == 1
    assert stats.embeddings_generated == 0
    voyage.embed.assert_not_called()


# ---------------------------------------------------------------------------
# Profile-driven config
# ---------------------------------------------------------------------------

@pytest.mark.unit
def test_hunt_languages_drops_markup_and_shell():
    langs = ["Python", "JavaScript", "CSS", "TypeScript", "Shell", "C++", "HTML", "Java"]
    assert hunt_languages(langs) == ["Python", "JavaScript", "TypeScript", "C++"]


@pytest.mark.unit
def test_hunt_topics_maps_aliases_and_drops_plumbing():
    frameworks = ["python-dotenv", "next", "react", "react-dom", "tailwindcss",
                  "@types/node", "fastapi", "Next"]
    assert hunt_topics(frameworks) == ["nextjs", "react", "tailwindcss", "fastapi"]


@pytest.mark.unit
def test_config_for_profile_uses_profile_stack():
    cfg = config_for_profile(["Python", "CSS", "Go"], ["fastapi"], max_total_issues=20)
    assert cfg.mode == "general"
    assert cfg.languages == ["Python", "Go"]
    assert cfg.topics == ["fastapi"]
    assert cfg.max_total_issues == 20
    assert cfg.min_stars == 1000


@pytest.mark.unit
def test_config_for_profile_falls_back_to_default_languages():
    cfg = config_for_profile(["HTML", "CSS"], [])
    assert cfg.languages == list(HunterConfig().languages)


@pytest.mark.unit
async def test_hunt_reports_failed_searches(session):
    from app.tools.github import AuthError

    gh = _FakeGH(repos=[], issues={})
    gh.search_repos = AsyncMock(side_effect=AuthError("Invalid or expired GitHub token"))
    stats = await hunt(
        gh=gh, router=_FakeRouter("{}"), embedder=_FakeVoyage(), session=session,
        config=_config(languages=["python", "go"]),
    )
    assert stats.errors == 4
    assert stats.error_samples == ["AuthError: Invalid or expired GitHub token"]
