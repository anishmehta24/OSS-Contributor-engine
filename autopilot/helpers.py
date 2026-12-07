"""State and GitHub helpers for oss-autopilot. Called as: python helpers.py <command> [args].

The calling script exports GH_USER and GH_TOKEN for the account being worked on, so every
gh call here acts as that account, and per-account state lives in data/<account>/."""
import fnmatch
import json
import os
import platform
import re
import subprocess
import sys
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DATA = ROOT / "data"
GH_USER = os.environ.get("GH_USER", "")
ACC = DATA / (GH_USER or "_no_account")
STATE = ACC / "state.json"
ACTIONS = ACC / "actions.jsonl"
REPOS = ACC / "repos.json"
NEEDS_YOU = DATA / "needs-you.md"
DIGEST_MARK = DATA / ".digest-offset"
FROZEN = DATA / "frozen.txt"
# Shared rules, then the user's own. Both are read; the strictest value wins.
RULE_FILES = [ROOT / "repo-rules.txt", ROOT / "local" / "repo-rules.txt"]
EXCLUDE_OWNERS = {o.lower() for o in os.environ.get("EXCLUDE_OWNERS", "").split()} | {GH_USER.lower()}
EPOCH = datetime(1970, 1, 1, tzinfo=timezone.utc)

BOT = re.compile(r"bot\b|\[bot\]|copilot|coderabbit|codecov|github-actions|dosu|sonar|claassistant|"
                 r"easycla|netlify|vercel|gemini-code-assist|greptile|sourcery|mergify|ellipsis|"
                 r"graphite|pre-commit-ci|dependabot|renovate|codex-connector|linux-foundation-easycla|"
                 r"cla-assistant|allcontributors|stale", re.I)
# Bots whose review comments can point at real bugs (the user asked to check these too).
BOT_REVIEWER = re.compile(r"coderabbit|copilot|baz|gemini-code-assist|greptile|sourcery|ellipsis|"
                          r"cursor|codex|qodo|sonar", re.I)


def env_f(name, default):
    return float(os.environ.get(name) or default)


def now():
    return datetime.now(timezone.utc)


def iso(dt):
    return dt.strftime("%Y-%m-%dT%H:%M:%SZ")


def parse(ts):
    return datetime.strptime(ts[:19], "%Y-%m-%dT%H:%M:%S").replace(tzinfo=timezone.utc)


def load(path, default):
    try:
        return json.loads(Path(path).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return default


def save(path, obj):
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    tmp = Path(str(path) + ".tmp")
    tmp.write_text(json.dumps(obj, indent=2, ensure_ascii=False), encoding="utf-8")
    tmp.replace(path)


def gh(*args):
    r = subprocess.run(["gh", *args], capture_output=True, text=True, encoding="utf-8")
    if r.returncode != 0:
        raise RuntimeError(r.stderr.strip())
    return r.stdout


def ghj(*args):
    return json.loads(gh(*args) or "null")


def state():
    st = load(STATE, {})
    for k in ("repos", "claims", "reviews", "meta"):
        st.setdefault(k, {})
    return st


def repo_of(item):
    return item["repository"]["nameWithOwner"]


def excluded(name):
    return name.split("/")[0].lower() in EXCLUDE_OWNERS


def is_bot(login, typename=""):
    return typename == "Bot" or bool(BOT.search(login or ""))


# ---------------------------------------------------------------- rules

def rule_lines():
    """Non-comment lines of every rules file, split into at least 5 columns."""
    out = []
    for f in RULE_FILES:
        for line in (f.read_text(encoding="utf-8").splitlines() if f.is_file() else []):
            if not line.strip() or line.lstrip().startswith("#"):
                continue
            cols = line.split(None, 5)
            if len(cols) >= 5:
                out.append(cols)
    return out


def frozen():
    if not FROZEN.is_file():
        return set()
    return {l.split("#")[0].strip().lower() for l in FROZEN.read_text(encoding="utf-8").splitlines()
            if l.split("#")[0].strip()}


def rules_for(repo):
    """Strictest matching rule for repo + this account: {replies, new, ping, note}."""
    r = {"replies": "post", "new": "yes", "ping": "yes", "note": ""}
    notes = []
    for cols in rule_lines():
        pat, acct, replies, new, ping = cols[:5]
        if acct not in ("*", GH_USER) or not fnmatch.fnmatch(repo.lower(), pat.lower()):
            continue
        if replies == "draft":
            r["replies"] = "draft"
        if new == "no":
            r["new"] = "no"
        if ping == "no":
            r["ping"] = "no"
        if len(cols) > 5:
            notes.append(cols[5].strip())
    if repo.lower() in frozen():
        r.update(replies="draft", new="no", ping="no")
        notes.append("FROZEN (data/frozen.txt): a maintainer pushed back here; the user decides what happens next")
    r["note"] = "; ".join(notes) or "(none)"
    return r


def cmd_rule(repo, field):
    print(rules_for(repo)[field])


# ---------------------------------------------------------------- GitHub searches

SEARCH_FIELDS = "repository,number,title,url,state,createdAt,closedAt,updatedAt"


def search_prs(*q, limit=1000):
    items = ghj("search", "prs", "--author", GH_USER, *q, "--limit", str(limit), "--json", SEARCH_FIELDS) or []
    return [p for p in items if not excluded(repo_of(p))]


def my_open_prs():
    return search_prs("--state", "open", limit=300)


def repo_meta(name, st):
    """Canonical name, license and archived flag, cached for a week. None if the repo is gone."""
    m = st["meta"].get(name.lower())
    if m and (now() - parse(m["at"])).days < 7:
        return m
    try:
        d = ghj("api", f"repos/{name}")
    except RuntimeError:
        m = {"gone": True, "at": iso(now())}
    else:
        m = {"name": d["full_name"], "license": (d.get("license") or {}).get("spdx_id") or "none",
             "archived": d.get("archived", False), "gone": False, "at": iso(now())}
    st["meta"][name.lower()] = m
    return m


def cmd_daily_left(kind):
    """How many new PRs/issues this account may still open in the rolling 24 h window."""
    since = f">={iso(now() - timedelta(hours=24))}"
    if kind == "pr":
        n, cap = len(search_prs("--created", since, limit=100)), env_f("MAX_NEW_PRS_PER_DAY", 2)
    else:
        items = ghj("search", "issues", "--author", GH_USER, "--created", since, "--limit", "100",
                    "--json", "repository,url") or []
        n, cap = len([i for i in items if not excluded(repo_of(i))]), env_f("MAX_NEW_ISSUES_PER_DAY", 2)
    print(max(0, int(cap) - n))


def cmd_claims_left():
    cut = now() - timedelta(hours=24)
    n = 0
    if ACTIONS.is_file():
        for line in ACTIONS.read_text(encoding="utf-8").splitlines():
            a = json.loads(line)
            n += a.get("type") == "claim" and parse(a["at"]) > cut
    print(max(0, int(env_f("MAX_CLAIMS_PER_DAY", 2)) - n))


# ---------------------------------------------------------------- discovery

def cmd_render(template, *pairs):
    text = Path(template).read_text(encoding="utf-8")
    for p in pairs:
        k, _, v = p.partition("=")
        if v.startswith("@") and Path(v[1:]).is_file():
            v = Path(v[1:]).read_text(encoding="utf-8")
        text = text.replace("{{" + k + "}}", v)
    sys.stdout.write(text)


def cmd_valid_json(path):
    try:
        json.loads(Path(path).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        sys.exit(1)


def cmd_session_id(path):
    """session_id from a claude output file: one JSON object (old) or stream-json lines (new)."""
    try:
        text = Path(path).read_text(encoding="utf-8")
    except OSError:
        print("")
        return
    for line in [text] + text.splitlines():
        try:
            sid = json.loads(line).get("session_id", "")
        except (ValueError, AttributeError):
            continue
        if sid:
            print(sid)
            return
    print("")


# Commands that change something on GitHub; shown as GITHUB> in the activity log, with their output.
OUTWARD = re.compile(r"\bgh\s+(pr|issue)\s+(create|comment|review|edit|close|reopen|ready|merge)\b|"
                     r"\bgh\s+api\b.*(\s-X\s*|--method\s*)(POST|PATCH|PUT|DELETE)|"
                     r"\bgh\s+api\b.*\s-(f|F|-field|-raw-field|-input)\b|\bgit\s+push\b", re.I | re.S)


def _short(text, n):
    text = " ".join(str(text).split())
    return text if len(text) <= n else text[:n - 3] + "..."


def _tool_line(name, inp):
    """One readable line for a tool call. Returns (text, is_outward)."""
    inp = inp if isinstance(inp, dict) else {}
    if name == "Bash":
        cmd = inp.get("command", "")
        out = bool(OUTWARD.search(cmd))
        return ("GITHUB> " if out else "$ ") + _short(cmd, 400), out
    path = inp.get("file_path") or inp.get("notebook_path") or inp.get("path") or ""
    if name in ("Read", "Write", "Edit", "NotebookEdit"):
        return f"{name.lower()} {path}", False
    if name in ("Grep", "Glob"):
        return f"search {inp.get('pattern', '')!r} in {path or '.'}", False
    if name == "WebFetch":
        return f"fetch {inp.get('url', '')}", False
    if name == "WebSearch":
        return f"web search {inp.get('query', '')!r}", False
    if name in ("Agent", "Task"):
        return f"subagent: {_short(inp.get('description') or inp.get('prompt', ''), 200)}", False
    if name == "PowerShell":
        cmd = inp.get("command", "")
        out = bool(OUTWARD.search(cmd))
        return ("GITHUB> " if out else "PS> ") + _short(cmd, 400), out
    out = "send" in name.lower() or "create" in name.lower()
    return f"{name} {_short(json.dumps(inp, ensure_ascii=False), 300)}", out


def _result_text(content):
    if isinstance(content, list):
        return " ".join(c.get("text", "") for c in content if isinstance(c, dict))
    return str(content or "")


def cmd_stream_log(tag, raw_file, activity_file):
    """Read claude stream-json from stdin. Save every line to raw_file and append a readable
    line per step (tool calls, what Claude says, errors, the outcome) to activity_file.
    Never stops reading early: claude must not see a broken pipe."""
    outward, start = set(), datetime.now()
    raw = open(raw_file, "a", encoding="utf-8", newline="\n")
    act = open(activity_file, "a", encoding="utf-8", newline="\n")

    def emit(msg, sub=False):
        act.write(f"[{datetime.now():%Y-%m-%d %H:%M:%S}] [{tag}] {'  | ' if sub else ''}{msg}\n")
        act.flush()

    for line in iter(sys.stdin.readline, ""):
        raw.write(line)
        raw.flush()
        try:
            ev = json.loads(line)
            kind, sub = ev.get("type"), bool(ev.get("parent_tool_use_id"))
            if kind == "system" and ev.get("subtype") == "init":
                emit(f"claude started (model {ev.get('model', '?')}, session {ev.get('session_id', '?')})")
            elif kind == "assistant":
                for c in ev.get("message", {}).get("content", []):
                    if c.get("type") == "text" and c.get("text", "").strip():
                        emit("says: " + _short(c["text"], 500), sub)
                    elif c.get("type") == "tool_use":
                        text, out = _tool_line(c.get("name", "?"), c.get("input"))
                        if out:
                            outward.add(c.get("id"))
                        emit(text, sub)
            elif kind == "user":
                content = ev.get("message", {}).get("content", [])
                for c in content if isinstance(content, list) else []:
                    if c.get("type") != "tool_result":
                        continue
                    text = _result_text(c.get("content"))
                    if c.get("is_error"):
                        emit("  ! error: " + _short(text, 300), sub)
                    elif c.get("tool_use_id") in outward:
                        emit("  -> " + _short(text, 300), sub)
            elif kind == "result":
                secs = int(ev.get("duration_ms", 0) / 1000) or int((datetime.now() - start).total_seconds())
                emit(f"finished: {ev.get('subtype', '?')}{' (ERROR)' if ev.get('is_error') else ''}, "
                     f"{secs // 60}m{secs % 60:02d}s, {ev.get('num_turns', '?')} turns, "
                     f"${ev.get('total_cost_usd', 0):.2f}")
                if ev.get("result"):
                    emit("final answer: " + _short(ev["result"], 500))
        except Exception:  # a line we can't read is still saved in raw_file
            pass
    raw.close()
    act.close()


def cmd_known_repos():
    known = {r["repo"] for r in load(REPOS, [])}
    try:
        known |= {repo_of(p) for p in search_prs(limit=1000)}
    except RuntimeError:
        pass
    print("\n".join(sorted(known)) or "(none)")


def cmd_no_new_work():
    """Repo patterns this account may not open new work in (repo-rules.txt and frozen repos), for discovery to avoid."""
    out = []
    for cols in rule_lines():
        if cols[1] in ("*", GH_USER) and cols[3] == "no":
            out.append(f"{cols[0]}  ({cols[5].strip() if len(cols) > 5 else 'no new work'})")
    out += [f"{r}  (frozen)" for r in sorted(frozen())]
    print("\n".join(out) or "(none)")


def cmd_discovery_new(day):
    """Repos first discovered on or after day (UTC YYYY-MM-DD) with a go or maybe verdict, one line each."""
    for r in load(REPOS, []):
        if r.get("discovered", "") >= day and r.get("verdict") in ("go", "maybe"):
            print(f"  {r['repo']} ({r['verdict']}): {' '.join(str(r.get('notes', '')).split())[:160]}")


def cmd_go_count():
    """How many discovered repos have a "go" verdict."""
    print(sum(r.get("verdict") == "go" for r in load(REPOS, [])))


def cmd_discovery_fresh(path, max_age_days):
    p = Path(path)
    ok = p.is_file() and now().timestamp() - p.stat().st_mtime < float(max_age_days) * 86400
    sys.exit(0 if ok else 1)


def cmd_merge_discovery(*files):
    by_repo = {r["repo"].lower(): r for r in load(REPOS, [])}
    added = 0
    for f in files:
        for r in load(f, []):
            if not isinstance(r, dict) or "/" not in r.get("repo", ""):
                continue
            key = r["repo"].lower()
            added += key not in by_repo
            r["discovered"] = by_repo.get(key, {}).get("discovered", iso(now())[:10])
            by_repo[key] = r
    repos = sorted(by_repo.values(), key=lambda r: (r.get("verdict") != "go", -(r.get("score") or 0)))
    save(REPOS, repos)
    go = sum(r.get("verdict") == "go" for r in repos)
    print(f"{len(repos)} repos total ({added} new), {go} with verdict 'go' -> {REPOS}")


# ---------------------------------------------------------------- new work

def cmd_pick_repos():
    """Repos to visit this run, best first: repo<TAB>open<TAB>merged_60d<TAB>merged_all<TAB>score."""
    st = state()
    cooldown = env_f("REPO_COOLDOWN_DAYS", 3) * 86400
    cap = int(env_f("MAX_OPEN_PRS_PER_REPO", 3))
    licenses = set(os.environ.get("LICENSES", "").split())
    open_c = Counter(repo_of(p).lower() for p in my_open_prs())
    merged = search_prs("--merged")
    all_c = Counter(repo_of(p).lower() for p in merged)
    d60 = now() - timedelta(days=60)
    m60 = Counter(repo_of(p).lower() for p in merged if p.get("closedAt") and parse(p["closedAt"]) > d60)
    recent = {repo_of(p).lower() for p in search_prs("--created", f">={iso(now() - timedelta(hours=24))}", limit=100)}
    extra = {r.lower() for r in os.environ.get("EXTRA_REPOS", "").split()}
    # FOCUS_REPOS come first in every run, may be revisited about daily and have their own open-PR limit.
    # They still count against the daily caps and follow repo-rules, frozen.txt and the 24 h one-PR-per-repo rule.
    focus = {r.lower() for r in os.environ.get("FOCUS_REPOS", "").split()}
    focus_cap = int(env_f("MAX_OPEN_PRS_PER_FOCUS_REPO", 4))
    focus_cooldown = env_f("FOCUS_COOLDOWN_DAYS", 0.75) * 86400
    disc = {r["repo"].lower() for r in load(REPOS, []) if r.get("verdict") == "go"}

    rows, seen = [], set()
    for key in sorted(set(all_c) | extra | focus | disc):
        meta = repo_meta(key, st)
        if meta.get("gone") or meta.get("archived"):
            continue
        name = meta["name"]
        low = name.lower()
        if low in seen or excluded(low):
            continue
        seen.add(low)
        if rules_for(name)["new"] == "no" or low in recent:
            continue
        o = open_c[low]
        is_focus = low in focus or key in focus
        if is_focus:
            if o >= focus_cap:
                continue
        elif o >= cap or (o > 0 and m60[low] == 0):   # earlier PRs here aren't moving: don't pile on
            continue
        last = st["repos"].get(name, {}).get("last_visit")
        if last and (now() - parse(last)).total_seconds() < (focus_cooldown if is_focus else cooldown):
            continue
        if licenses and meta["license"] not in licenses and meta["license"] != "NOASSERTION":
            continue
        score = 3 * m60[low] + all_c[low] + 4 * (low in extra or key in extra) + 2 * (low in disc) - 2 * o + 100 * is_focus
        rows.append((score, name, o, m60[low], all_c[low]))
    save(STATE, st)
    for score, name, o, m, a in sorted(rows, key=lambda r: (-r[0], r[1])):
        print(f"{name}\t{o}\t{m}\t{a}\t{score}")


def cmd_repo_context(repo):
    """Write the per-repo blocks the contribute prompt needs; print KEY=@file pairs."""
    out = ACC / "tmp"
    out.mkdir(parents=True, exist_ok=True)
    info = next((r for r in load(REPOS, []) if r["repo"].lower() == repo.lower()), {})
    mine = [p for p in my_open_prs() if repo_of(p).lower() == repo.lower()]
    past = []
    if ACTIONS.is_file():
        for line in ACTIONS.read_text(encoding="utf-8").splitlines():
            a = json.loads(line)
            if a.get("repo", "").lower() == repo.lower() and a.get("type") != "skip":
                past.append(f"{a['at'][:10]} {a.get('type')}: {a.get('issue') or a.get('url') or ''} {a.get('note', '')}".strip())
    past += [f"claim: {k}" for k in state()["claims"] if f"github.com/{repo.lower()}/" in k.lower()]
    st = state()
    meta = repo_meta(repo, st)
    save(STATE, st)
    (out / "info.txt").write_text(json.dumps(info, indent=2) if info else "(not from discovery)", encoding="utf-8")
    (out / "mine.txt").write_text("\n".join(f"#{p['number']} {p['title']} (opened {p['createdAt'][:10]})" for p in mine) or "(none)", encoding="utf-8")
    (out / "past.txt").write_text("\n".join(past[-30:]) or "(none)", encoding="utf-8")
    (out / "rule.txt").write_text(rules_for(repo)["note"], encoding="utf-8")
    print(f"REPO_INFO=@{out / 'info.txt'}\nMY_OPEN_PRS=@{out / 'mine.txt'}\nPAST_WORK=@{out / 'past.txt'}\n"
          f"RULE_NOTE=@{out / 'rule.txt'}\nLICENSE={meta.get('license', 'unknown')}")


def add_needs_user(items, source):
    """Append items to needs-you.md; return how many were urgent."""
    urgent = 0
    if not items:
        return 0
    with open(NEEDS_YOU, "a", encoding="utf-8") as f:
        for it in items:
            if not isinstance(it, dict):
                it = {"what": str(it)}
            flag = "URGENT " if it.get("urgent") else ""
            urgent += bool(it.get("urgent"))
            f.write(f"- [ ] {iso(now())[:10]} [{GH_USER}] {flag}{it.get('what', '')} {it.get('url', '')} ({source})\n")
            if it.get("draft"):
                f.write("".join(f"      > {l}\n" for l in str(it["draft"]).splitlines()))
            if it.get("freeze_repo") and it.get("url", "").startswith("https://github.com/"):
                repo = "/".join(it["url"].split("/")[3:5])
                with open(FROZEN, "a", encoding="utf-8") as fz:
                    fz.write(f"{repo}  # frozen {iso(now())[:10]} by autopilot: {it.get('what', '')[:120]}\n")
    return urgent


def cmd_record_contribution(result_file):
    """Log a contribute result and update state; print '<prs> <claims> <urgent>'."""
    res = load(result_file, {})
    st = state()
    repo = res.get("repo", "")
    st["repos"].setdefault(repo, {})["last_visit"] = iso(now())
    prs = claims = 0
    ACC.mkdir(parents=True, exist_ok=True)
    with open(ACTIONS, "a", encoding="utf-8") as f:
        for a in res.get("actions", []):
            a = {"repo": repo, "at": iso(now()), **a}
            f.write(json.dumps(a, ensure_ascii=False) + "\n")
            if a.get("type") == "pr":
                prs += 1
            elif a.get("type") == "claim" and a.get("issue"):
                claims += 1
                st["claims"][a["issue"]] = {"comment": a.get("url", ""), "at": a["at"], "status": "waiting"}
    save(STATE, st)
    print(prs, claims, add_needs_user(res.get("needs_user"), repo))


def cmd_pending_claims():
    """Print claims that need a follow-up, as JSON lines; expire stale ones."""
    st = state()
    expiry = env_f("CLAIM_EXPIRY_DAYS", 10) * 86400
    for url, c in list(st["claims"].items()):
        if c.get("status") != "waiting":
            continue
        m = re.match(r"https://github.com/([^/]+/[^/]+)/issues/(\d+)", url)
        if not m:
            continue
        try:
            iss = ghj("issue", "view", m.group(2), "-R", m.group(1), "--json", "assignees,state,comments,updatedAt")
        except RuntimeError:
            continue
        assignees = [a["login"] for a in iss["assignees"]]
        others_replied = any(parse(x["createdAt"]) > parse(c["at"]) and x["author"]["login"] != GH_USER
                             for x in iss["comments"])
        if iss["state"] != "OPEN" or (assignees and GH_USER not in assignees):
            c["status"] = "lost"
        elif GH_USER in assignees or others_replied:
            print(json.dumps({"issue": url, "claim": c.get("comment", ""), "at": c["at"],
                              "assignees": ", ".join(assignees) or "(none)"}))
        elif (now() - parse(c["at"])).total_seconds() > expiry:
            c["status"] = "expired"
    save(STATE, st)


def cmd_record_claim(result_file):
    res = load(result_file, {})
    st = state()
    if res.get("issue") in st["claims"] and res.get("status") in ("pr_opened", "lost"):
        st["claims"][res["issue"]]["status"] = res["status"]
    save(STATE, st)
    if res.get("status") == "pr_opened":
        with open(ACTIONS, "a", encoding="utf-8") as f:
            f.write(json.dumps({"repo": "/".join(res["issue"].split("/")[3:5]), "at": iso(now()),
                                "type": "pr", "issue": res["issue"], "url": res.get("url", "")}) + "\n")
    add_needs_user(res.get("needs_user"), res.get("issue", ""))
    print(1 if res.get("status") == "pr_opened" else 0)


# ---------------------------------------------------------------- comments

PR_QUERY = """query($o:String!,$r:String!,$n:Int!){repository(owner:$o,name:$r){pullRequest(number:$n){
  title url state createdAt mergeable headRefOid
  commits(last:1){nodes{commit{committedDate statusCheckRollup{state}}}}
  comments(last:40){nodes{author{login __typename} createdAt body url}}
  reviews(last:40){nodes{author{login __typename} state createdAt body url
    comments(first:30){nodes{author{login} createdAt body path url}}}}}}}"""

ITEM_QUERY = """query($o:String!,$r:String!,$n:Int!){repository(owner:$o,name:$r){issueOrPullRequest(number:$n){
  __typename
  ... on Issue {title url state comments(last:40){nodes{author{login __typename} createdAt body url}}}
  ... on PullRequest {title url state comments(last:40){nodes{author{login __typename} createdAt body url}}
    reviews(last:40){nodes{author{login __typename} state createdAt body url
      comments(first:30){nodes{author{login} createdAt body path url}}}}}}}}"""


def graphql(query, repo, number, key):
    o, r = repo.split("/")
    d = ghj("api", "graphql", "-f", f"query={query}", "-f", f"o={o}", "-f", f"r={r}", "-F", f"n={number}")
    return d["data"]["repository"][key]


def events_of(node):
    ev = []
    for c in (node.get("comments") or {}).get("nodes", []):
        a = c.get("author") or {}
        login = a.get("login", "ghost")
        ev.append({"at": c["createdAt"], "who": login, "bot": is_bot(login, a.get("__typename", "")),
                   "kind": "comment", "body": c["body"] or "", "url": c["url"]})
    for v in (node.get("reviews") or {}).get("nodes", []):
        a = v.get("author") or {}
        login = a.get("login", "ghost")
        bot = is_bot(login, a.get("__typename", ""))
        if (v["body"] or "").strip() or v["state"] in ("APPROVED", "CHANGES_REQUESTED"):
            ev.append({"at": v["createdAt"], "who": login, "bot": bot, "kind": f"review {v['state']}",
                       "body": v["body"] or "", "url": v["url"]})
        for ic in v["comments"]["nodes"]:
            il = (ic.get("author") or {}).get("login", login)
            ev.append({"at": ic["createdAt"], "who": il, "bot": bot or is_bot(il), "kind": f"inline {ic['path']}",
                       "body": ic["body"] or "", "url": ic["url"]})
    return sorted(ev, key=lambda e: e["at"])


def fmt_activity(evs):
    return "\n\n".join(f"[{e['at'][:16]}] {e['who']}{' (bot)' if e['bot'] else ''} ({e['kind']}) {e['url']}\n"
                       f"{e['body'].strip()[:3000]}" for e in evs) or "(no new comments)"


def cmd_review_queue(out_file):
    """Open PRs, authored issues and @mentions with something new to handle -> out_file."""
    st = state()
    seen_all = st["reviews"]
    lookback = now() - timedelta(days=env_f("MENTION_LOOKBACK_DAYS", 7))

    def cutoff(key, last_mine, first_seen_floor=EPOCH):
        lh = seen_all.get(key, {}).get("last_handled")
        return max(last_mine, parse(lh) if lh else first_seen_floor)

    def build_pr(p):
        repo, num = repo_of(p), p["number"]
        try:
            pr = graphql(PR_QUERY, repo, num, "pullRequest")
        except (RuntimeError, KeyError, TypeError):
            return None
        commit = pr["commits"]["nodes"][0]["commit"] if pr["commits"]["nodes"] else {}
        evs = events_of(pr)
        mine = [parse(e["at"]) for e in evs if e["who"] == GH_USER]
        if commit.get("committedDate"):
            mine.append(parse(commit["committedDate"]))
        key = f"{repo}#{num}"
        cut = cutoff(key, max(mine) if mine else EPOCH)
        new = [e for e in evs if e["who"] != GH_USER and parse(e["at"]) > cut]
        human = [e for e in new if not e["bot"]]
        botrev = [e for e in new if e["bot"] and BOT_REVIEWER.search(e["who"]) and not e["kind"].startswith("comment")]
        seen = seen_all.get(key, {})
        reasons = []
        if human:
            reasons.append(f"{len(human)} new comment(s)/review(s) from people")
        if botrev:
            reasons.append(f"{len(botrev)} new bot review comment(s)")
        if pr["mergeable"] == "CONFLICTING" and seen.get("conflict_sha") != pr["headRefOid"]:
            reasons.append("merge conflict with the base branch")
        ci = (commit.get("statusCheckRollup") or {}).get("state")
        if ci in ("FAILURE", "ERROR") and seen.get("ci_sha") != pr["headRefOid"]:
            reasons.append("CI is failing on the latest commit")
        if not reasons:
            return None
        return {"key": key, "kind": "pull request", "repo": repo, "number": num, "url": pr["url"],
                "title": pr["title"], "head": pr["headRefOid"], "reasons": reasons,
                "activity": fmt_activity(new), "has_human": bool(human),
                "last_human_at": max((e["at"] for e in human), default="")}

    def build_item(it, kind):
        repo, num = repo_of(it), it["number"]
        key = f"{repo}#{num}"
        lh = seen_all.get(key, {}).get("last_handled")
        if lh and parse(it["updatedAt"]) <= parse(lh):
            return None
        try:
            node = graphql(ITEM_QUERY, repo, num, "issueOrPullRequest")
        except (RuntimeError, KeyError, TypeError):
            return None
        evs = events_of(node)
        mine = [parse(e["at"]) for e in evs if e["who"] == GH_USER]
        # First time we see an item, only look back MENTION_LOOKBACK_DAYS so old threads aren't replayed.
        cut = cutoff(key, max(mine) if mine else EPOCH, lookback)
        new = [e for e in evs if e["who"] != GH_USER and parse(e["at"]) > cut]
        if kind == "mention":
            hits = [e for e in new if not e["bot"] and f"@{GH_USER.lower()}" in e["body"].lower()]
            reason = f"{GH_USER} was @mentioned {len(hits)} time(s) on someone else's thread"
        else:
            hits = [e for e in new if not e["bot"]]
            reason = f"{len(hits)} new comment(s) on an issue {GH_USER} opened ({node['state'].lower()})"
        if not hits:
            return None
        return {"key": key, "kind": "pull request" if node["__typename"] == "PullRequest" else "issue",
                "repo": repo, "number": num, "url": node["url"], "title": node["title"], "head": "",
                "reasons": [reason], "activity": fmt_activity(new), "has_human": True,
                "last_human_at": max(e["at"] for e in hits)}

    since = iso(lookback)[:10]
    prs = my_open_prs()
    issues = (ghj("search", "issues", "--author", GH_USER, "--state", "open", "--limit", "200",
                  "--json", "repository,number,title,url,updatedAt") or [])
    issues += (ghj("search", "issues", "--author", GH_USER, "--state", "closed", "--updated", f">={since}",
                   "--limit", "100", "--json", "repository,number,title,url,updatedAt") or [])
    mentions = (ghj("search", "issues", "--mentions", GH_USER, "--include-prs", "--updated", f">={since}",
                    "--limit", "100", "--json", "repository,number,title,url,updatedAt,author") or [])
    issues = [i for i in issues if not excluded(repo_of(i))]
    own_keys = {f"{repo_of(x)}#{x['number']}" for x in prs + issues}
    mentions = [m for m in mentions if not excluded(repo_of(m)) and f"{repo_of(m)}#{m['number']}" not in own_keys
                and (m.get("author") or {}).get("login") != GH_USER]

    with ThreadPoolExecutor(8) as ex:
        queue = list(ex.map(build_pr, prs))
        queue += list(ex.map(lambda i: build_item(i, "issue"), issues))
        queue += list(ex.map(lambda m: build_item(m, "mention"), mentions))
    queue = [q for q in queue if q]
    for q in queue:
        r = rules_for(q["repo"])
        q["mode"], q["rule_note"] = r["replies"], r["note"]
    queue.sort(key=lambda q: (not q["has_human"], q["key"]))
    save(out_file, queue)
    print(len(queue))


def cmd_queue_item(queue_file, index, field):
    item = load(queue_file, [])[int(index)]
    val = item[field]
    if isinstance(val, list):
        val = "\n".join(f"- {v}" for v in val)
    sys.stdout.write(str(val))


def cmd_queue_list(queue_file):
    for q in load(queue_file, []):
        print(f"{q['url']} [{q['mode']}] | {'; '.join(q['reasons'])}")


def cmd_baseline(queue_file, keep_days="0"):
    """Mark queued items as handled now (skip the backlog on a first run). Items with a human
    comment from the last keep_days days stay queued. Prints how many were marked."""
    st = state()
    keep = now() - timedelta(days=float(keep_days))
    marked = 0
    for q in load(queue_file, []):
        if float(keep_days) > 0 and q.get("last_human_at") and parse(q["last_human_at"]) > keep:
            continue
        marked += 1
        s = st["reviews"].setdefault(q["key"], {})
        s["last_handled"] = iso(now())
        if q.get("head"):
            s["conflict_sha"] = s["ci_sha"] = q["head"]
    save(STATE, st)
    print(marked)


def cmd_record_review(queue_file, index, result_file):
    """Store what was handled; print the number of urgent needs-you items."""
    item = load(queue_file, [])[int(index)]
    res = load(result_file, {})
    st = state()
    seen = st["reviews"].setdefault(item["key"], {})
    seen["last_handled"] = iso(now())
    if item.get("head"):
        # Remember the head we already tried for conflicts/CI, so an unfixable one isn't retried every pass.
        seen["conflict_sha"] = seen["ci_sha"] = item["head"]
    save(STATE, st)
    with open(ACC / "reviews.jsonl", "a", encoding="utf-8") as f:
        f.write(json.dumps({"at": iso(now()), "url": item["url"], "mode": item["mode"],
                            "done": res.get("done", [])}, ensure_ascii=False) + "\n")
    print(add_needs_user(res.get("needs_user"), item["url"]))


# ---------------------------------------------------------------- status + follow-ups

def _excerpt(body, limit=220):
    """The gist of a comment for the digest: no quoted lines or HTML comments, whitespace collapsed."""
    body = re.sub(r"<!--.*?-->", " ", body or "", flags=re.S)
    body = re.sub(r"```suggestion\s*(.*?)```", lambda m: 'suggests: "' + " ".join(m.group(1).split()) + '"', body, flags=re.S)
    body = body.replace("```", "")
    text = " ".join(" ".join(l for l in body.splitlines() if not l.lstrip().startswith(">")).split())
    return text if len(text) <= limit else text[: limit - 1].rstrip() + "…"


def _speaker(e):
    kind = e["kind"]
    if kind.startswith("review "):
        state = kind.split(" ", 1)[1]
        return f"{e['who']} ({ {'APPROVED': 'approved', 'CHANGES_REQUESTED': 'requested changes'}.get(state, 'reviewed') })"
    if kind.startswith("inline "):
        return f"{e['who']} on {kind.split(' ', 1)[1]}"
    return e["who"]


def cmd_status(out_md, stale_file):
    """What changed for this account in the last 24 h -> out_md (plain text): PRs merged, opened and closed, and who
    else commented on its PRs, its issues and threads that @mention it. Follow-up candidates -> stale_file."""
    merged = search_prs("--merged")
    open_prs = my_open_prs()
    day = now() - timedelta(hours=24)
    since = iso(day)
    merged_24 = [p for p in merged if p.get("closedAt") and parse(p["closedAt"]) > day]
    opened_24 = [p for p in search_prs("--created", f">={since}", limit=100)]
    merged_urls = {p["url"] for p in merged}
    closed_24 = [p for p in search_prs("--state", "closed", "--closed", f">={since}", limit=100)
                 if p["url"] not in merged_urls]
    stale_days = env_f("STALE_DAYS", 10)

    def fetch(query, key):
        def go(it):
            try:
                return it, graphql(query, repo_of(it), it["number"], key)
            except (RuntimeError, KeyError, TypeError):
                return it, None
        return go

    def idle(p, pr):
        repo = repo_of(p)
        if pr is None or rules_for(repo)["ping"] == "no":
            return None
        evs = [e for e in events_of(pr) if not e["bot"]]
        commit = pr["commits"]["nodes"][0]["commit"] if pr["commits"]["nodes"] else {}
        times = [parse(pr["createdAt"])] + [parse(e["at"]) for e in evs]
        if commit.get("committedDate"):
            times.append(parse(commit["committedDate"]))
        others = [parse(e["at"]) for e in evs if e["who"] != GH_USER]
        mine = [parse(e["at"]) for e in evs if e["who"] == GH_USER]
        if others and (not mine or max(others) > max(mine)):
            return None  # the reviewer is waiting on us: that's the comments job, not a follow-up
        days = (now() - max(times)).days
        if days < stale_days:
            return None
        return {"url": pr["url"], "repo": repo, "title": pr["title"], "idle_days": days,
                "ci": (commit.get("statusCheckRollup") or {}).get("state") or "none",
                "conflict": pr["mergeable"] == "CONFLICTING"}

    with ThreadPoolExecutor(8) as ex:
        open_nodes = list(ex.map(fetch(PR_QUERY, "pullRequest"), open_prs))
    stale = sorted([s for s in (idle(p, pr) for p, pr in open_nodes) if s], key=lambda s: -s["idle_days"])
    save(stale_file, stale)

    # Other threads where someone may have spoken in the last 24 h: PRs closed today, issues this account opened,
    # and threads that @mention it (where only the comments naming it count).
    issues = ghj("search", "issues", "--author", GH_USER, "--updated", f">={since}", "--limit", "100",
                 "--json", "repository,number,title,url") or []
    mentions = ghj("search", "issues", "--mentions", GH_USER, "--include-prs", "--updated", f">={since}",
                   "--limit", "100", "--json", "repository,number,title,url") or []
    seen = {p["url"] for p in open_prs}
    extra, mention_urls = [], set()
    for it, is_mention in [(x, False) for x in merged_24 + closed_24 + issues] + [(x, True) for x in mentions]:
        if excluded(repo_of(it)) or it["url"] in seen:
            continue
        seen.add(it["url"])
        extra.append(it)
        if is_mention:
            mention_urls.add(it["url"])
    with ThreadPoolExecutor(8) as ex:
        extra_nodes = list(ex.map(fetch(ITEM_QUERY, "issueOrPullRequest"), extra))

    threads = []
    for it, node in open_nodes + extra_nodes:
        if not node:
            continue
        evs = [e for e in events_of(node)
               if not e["bot"] and e["who"].lower() != GH_USER.lower() and parse(e["at"]) > day]
        if it["url"] in mention_urls:
            evs = [e for e in evs if f"@{GH_USER.lower()}" in e["body"].lower()]
        if evs:
            threads.append((f"{repo_of(it)}#{it['number']}", node.get("title") or it.get("title", ""), evs))

    def line(p):
        return f"    {repo_of(p)}#{p['number']} {p['title'][:90]}"

    L = [GH_USER]
    if merged_24:
        L += ["  Merged:"] + [line(p) for p in merged_24]
    if opened_24:
        L += ["  Opened:"] + [line(p) for p in opened_24]
    if closed_24:
        L += ["  Closed without merging:"] + [line(p) for p in closed_24]
    if threads:
        L += ["  Comments:"]
        for key, title, evs in sorted(threads):
            L += [f"    {key} {title[:90]}"]
            for e in evs[-5:]:
                gist = _excerpt(e["body"])
                L += [f"      {_speaker(e)}: {gist}" if gist else f"      {_speaker(e)}"]
            if len(evs) > 5:
                L += [f"      (and {len(evs) - 5} earlier)"]
    if len(L) == 1:
        L += ["  Nothing new."]
    Path(out_md).write_text("\n".join(L) + "\n", encoding="utf-8")
    print(len(stale))


def cmd_ping_candidates(stale_file, out_file):
    """At most one stale PR per repo, oldest first, capped at MAX_PINGS_PER_RUN."""
    picked, repos = [], set()
    for s in load(stale_file, []):
        if s["repo"] in repos:
            continue
        repos.add(s["repo"])
        picked.append(f"{s['url']} | {s['repo']} | idle {s['idle_days']} days | CI {s['ci']}"
                      f"{' | merge conflict' if s['conflict'] else ''} | {s['title']}")
        if len(picked) >= int(env_f("MAX_PINGS_PER_RUN", 3)):
            break
    Path(out_file).write_text("\n".join(picked), encoding="utf-8")
    print(len(picked))


def cmd_record_pings(result_file, md_file):
    res = load(result_file, {})
    pinged = res.get("pinged", [])
    if pinged:
        # Follow-ups are posted under the account's name, so the digest lists them; skipped ones stay in the logs.
        md = Path(md_file)
        text = md.read_text(encoding="utf-8").replace("  Nothing new.\n", "")
        text += "  Follow-ups sent:\n" + "".join(f"    {p.get('url', '')}\n" for p in pinged)
        md.write_text(text, encoding="utf-8")
    with open(ACTIONS, "a", encoding="utf-8") as f:
        for p in pinged:
            f.write(json.dumps({"repo": "/".join(p.get("url", "").split("/")[3:5]), "at": iso(now()),
                                "type": "ping", "url": p.get("comment_url", ""), "issue": p.get("url", "")}) + "\n")
    add_needs_user(res.get("needs_user"), "follow-ups")


def cmd_needs_you_new():
    """needs-you.md lines added since the last digest."""
    if not NEEDS_YOU.is_file():
        return
    raw = NEEDS_YOU.read_bytes()
    off = int(DIGEST_MARK.read_text() or 0) if DIGEST_MARK.is_file() else 0
    sys.stdout.write(raw[off if off <= len(raw) else 0:].decode("utf-8", "replace"))


def cmd_needs_you_short():
    """Items added to needs-you.md since the last digest, one short line each (drafts stay in the file)."""
    if not NEEDS_YOU.is_file():
        return
    raw = NEEDS_YOU.read_bytes()
    off = int(DIGEST_MARK.read_text() or 0) if DIGEST_MARK.is_file() else 0
    for entry in raw[off if off <= len(raw) else 0:].decode("utf-8", "replace").splitlines():
        m = re.match(r"- \[ \] \S+ (\[[^\]]+\]) (.*)", entry)
        if not m:
            continue
        rest = re.sub(r"\s*\([^()]*\)$", "", m.group(2))  # the source in brackets at the end
        urls = re.findall(r"https://[^\s)]+", rest)
        text = " ".join(re.sub(r"https://[^\s)]+", "", rest).split())
        if len(text) > 160:
            text = text[:159].rstrip() + "…"
        print(f"  - {m.group(1)} {text}" + (f" {urls[-1]}" if urls else ""))


def cmd_mark_digest():
    DIGEST_MARK.write_text(str(NEEDS_YOU.stat().st_size if NEEDS_YOU.is_file() else 0))


def ram_gb():
    """Installed RAM in GB (rounded), or 0 if it can't be read."""
    try:
        if os.name == "nt":
            import ctypes

            class MemoryStatus(ctypes.Structure):
                _fields_ = [("dwLength", ctypes.c_ulong), ("dwMemoryLoad", ctypes.c_ulong),
                            ("ullTotalPhys", ctypes.c_ulonglong), ("ullAvailPhys", ctypes.c_ulonglong),
                            ("ullTotalPageFile", ctypes.c_ulonglong), ("ullAvailPageFile", ctypes.c_ulonglong),
                            ("ullTotalVirtual", ctypes.c_ulonglong), ("ullAvailVirtual", ctypes.c_ulonglong),
                            ("ullAvailExtendedVirtual", ctypes.c_ulonglong)]
            m = MemoryStatus()
            m.dwLength = ctypes.sizeof(MemoryStatus)
            ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(m))
            total = m.ullTotalPhys
        elif sys.platform == "darwin":
            total = int(subprocess.run(["sysctl", "-n", "hw.memsize"], capture_output=True, text=True).stdout)
        else:
            total = os.sysconf("SC_PAGE_SIZE") * os.sysconf("SC_PHYS_PAGES")
        return -(-total // 2**30)   # round up: the OS reports a little less than what is installed
    except Exception:
        return 0


def cmd_machine():
    """One line for the prompts: OS, shell and RAM, e.g. 'Windows 11 with Git Bash, 8 GB RAM'."""
    if os.name == "nt":
        build = sys.getwindowsversion().build
        osname = f"Windows {'11' if build >= 22000 else platform.release()} with Git Bash"
    elif sys.platform == "darwin":
        osname = f"macOS {platform.mac_ver()[0]}".strip()
    else:
        osname = "Linux"
        try:
            for line in Path("/etc/os-release").read_text().splitlines():
                if line.startswith("PRETTY_NAME="):
                    osname = line.split("=", 1)[1].strip('"')
        except OSError:
            pass
    gb = ram_gb()
    print(f"{osname}, {gb} GB RAM" if gb else osname)


if __name__ == "__main__":
    cmd, *args = sys.argv[1:]
    globals()["cmd_" + cmd.replace("-", "_")](*args)
