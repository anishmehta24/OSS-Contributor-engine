#!/usr/bin/env bash
# setup.sh: set oss-autopilot up for one GitHub account on this machine (Windows with Git Bash, macOS or Linux).
# Checks the tools it needs, writes your settings to local/, skips your old comment backlog, and schedules the jobs.
#
#   ./setup.sh                     # asks a few questions
#   ./setup.sh --yes [options]     # no questions: options and defaults only
#
# Options:
#   --login LOGIN          GitHub account to work as (default: the account gh is signed in as)
#   --name "NAME"          name on commits (default: git config user.name)
#   --email EMAIL          email on commits (default: git config user.email)
#   --prs-per-day N        new PRs per rolling 24 h, 1-10 (default 2)
#   --repos "o/r o/r"      repos to always consider for new work
#   --interests "TEXT"     what you'd like to work on, in a few words (goes into the account rules)
#   --licenses "MIT ..."   only work in repos under these SPDX licenses (default: any)
#   --email-to ADDRESS     email the daily digest here (needs an email MCP tool in Claude Code, see config.sh)
#   --no-schedule          don't schedule the jobs (run ./schedule.sh install later)
#   --no-baseline          don't skip the existing comment backlog
#   --no-discover          don't search for repos now (the weekly discovery job still will)
#   --force                overwrite an existing local/config.sh
set -uo pipefail
if (( BASH_VERSINFO[0] < 4 || (BASH_VERSINFO[0] == 4 && BASH_VERSINFO[1] < 4) )); then
  echo "oss-autopilot needs bash 4.4 or newer (this is $BASH_VERSION). On macOS: brew install bash, then run: $(command -v brew >/dev/null && echo "$(brew --prefix)/bin/bash" || echo bash) ./setup.sh" >&2
  exit 1
fi
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT" || exit 1

LOGIN="" NAME="" EMAIL="" PRS="" REPOS="" INTERESTS="" LICENSES_IN="" EMAIL_TO_IN=""
YES=0 SCHEDULE=1 BASELINE=1 DISCOVER=1 FORCE=0
while (( $# )); do
  case "$1" in
    --login) LOGIN="$2"; shift 2 ;;
    --name) NAME="$2"; shift 2 ;;
    --email) EMAIL="$2"; shift 2 ;;
    --prs-per-day) PRS="$2"; shift 2 ;;
    --repos) REPOS="$2"; shift 2 ;;
    --interests) INTERESTS="$2"; shift 2 ;;
    --licenses) LICENSES_IN="$2"; shift 2 ;;
    --email-to) EMAIL_TO_IN="$2"; shift 2 ;;
    --no-schedule) SCHEDULE=0; shift ;;
    --no-baseline) BASELINE=0; shift ;;
    --no-discover) DISCOVER=0; shift ;;
    --yes | -y) YES=1; shift ;;
    --force) FORCE=1; shift ;;
    -h | --help) sed -n '2,23p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) echo "setup.sh: unknown option $1 (see ./setup.sh --help)" >&2; exit 2 ;;
  esac
done

die() { echo "setup.sh: $*" >&2; exit 1; }
# ask <var> <question> <default>: interactive answer, or the default with --yes.
ask() {
  local __v="$1" q="$2" def="$3" ans
  if (( YES )); then printf -v "$__v" '%s' "$def"; return; fi
  read -r -p "$q${def:+ [$def]}: " ans
  printf -v "$__v" '%s' "${ans:-$def}"
}
yesno() {   # yesno <question> <default y|n> -> 0 for yes
  local ans
  if (( YES )); then [[ "$2" == y ]]; return; fi
  read -r -p "$1 [$( [[ "$2" == y ]] && echo Y/n || echo y/N )]: " ans
  ans="${ans:-$2}"; [[ "${ans,,}" == y* ]]
}
# A value for local/config.sh, in double quotes.
q() { local s="${1//\\/\\\\}"; s="${s//\"/\\\"}"; s="${s//\$/\\\$}"; s="${s//\`/\\\`}"; printf '"%s"' "$s"; }

# ---- 1. tools
echo "Checking what oss-autopilot needs:"
missing=0
row() { printf '  %-8s %s\n' "$1" "$2"; }
row ok "bash $BASH_VERSION"
if command -v git >/dev/null; then row ok "$(git --version)"; else row MISSING "git: https://git-scm.com/downloads"; missing=1; fi
PY=""
for c in python3 python; do
  if command -v "$c" >/dev/null && "$c" -c 'import sys; sys.exit(sys.version_info < (3, 8))' >/dev/null 2>&1; then PY="$c"; break; fi
done
if [[ -n "$PY" ]]; then row ok "$("$PY" --version 2>&1 | tr -d '\r')"; else row MISSING "Python 3.8+: https://www.python.org/downloads/"; missing=1; fi
GH_LOGIN=""
if command -v gh >/dev/null; then
  GH_LOGIN="$(gh api user --jq .login 2>/dev/null | tr -d '\r')"
  if [[ -n "$GH_LOGIN" ]]; then row ok "gh $(gh --version | head -1 | awk '{print $3}'), signed in as $GH_LOGIN"
  else row MISSING "gh is installed but not signed in: run gh auth login"; missing=1; fi
else row MISSING "GitHub CLI: https://cli.github.com, then gh auth login"; missing=1; fi
if command -v claude >/dev/null; then row ok "Claude Code $(claude --version 2>/dev/null | head -1 | awk '{print $1}' | tr -d '\r')"
else row MISSING "Claude Code: https://claude.com/claude-code (install it and sign in once by running claude)"; missing=1; fi
(( missing )) && die "install what's missing above, then run ./setup.sh again"

[[ -f local/config.sh && $FORCE -eq 0 ]] && die "local/config.sh already exists. Edit it, or run ./setup.sh --force to start over."

# ---- 2. answers
echo
ask LOGIN "GitHub account the jobs work as" "${LOGIN:-$GH_LOGIN}"
[[ "$LOGIN" =~ ^[A-Za-z0-9-]+$ ]] || die "'$LOGIN' is not a GitHub login"
gh auth token -u "$LOGIN" >/dev/null 2>&1 || die "gh has no token for $LOGIN: run gh auth login and sign in as $LOGIN"
ask NAME "Name on commits" "${NAME:-$(git config --global user.name)}"
ask EMAIL "Email on commits" "${EMAIL:-$(git config --global user.email)}"
[[ -n "$NAME" ]] || die "a commit name is needed (--name)"
[[ "$EMAIL" == *@* ]] || die "a commit email is needed (--email); GitHub's noreply address works: ID+$LOGIN@users.noreply.github.com"
ask PRS "New PRs per 24 hours (1-10)" "${PRS:-2}"
[[ "$PRS" =~ ^([1-9]|10)$ ]] || die "PRs per day must be 1-10"
ask INTERESTS "What would you like to work on? (languages, areas; optional)" "$INTERESTS"
ask REPOS "Repos to always consider, owner/name separated by spaces (optional)" "$REPOS"
for r in $REPOS; do [[ "$r" =~ ^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$ ]] || die "'$r' is not owner/name"; done
ask LICENSES_IN "Only these licenses, SPDX ids separated by spaces (optional, empty = any)" "$LICENSES_IN"
ask EMAIL_TO_IN "Email the daily digest to (optional, needs an email MCP tool in Claude Code)" "$EMAIL_TO_IN"

# ---- 3. pushing over https needs a git credential helper (gh can be it)
proto="$(gh config get git_protocol 2>/dev/null | tr -d '\r')"
if [[ "$proto" != ssh ]] && ! git config --get-regexp '^credential\..*helper' >/dev/null 2>&1; then
  echo
  echo "git has no credential helper, so pushing to GitHub over https would fail."
  if yesno "Let gh handle git credentials (runs: gh auth setup-git)?" y; then
    gh auth setup-git || die "gh auth setup-git failed"
  else
    echo "  Skipped. Pushes will fail until git can authenticate to GitHub."
  fi
fi

# ---- 4. write local/
mkdir -p local
{
  echo "# Settings for this machine, written by setup.sh on $(date +%F). Overrides config.sh. Not committed."
  echo "# Every other setting (caps, schedule, models, budget) can be copied here from config.sh and changed."
  echo
  echo "ACCOUNTS=($LOGIN)"
  echo "GIT_NAME=$(q "$NAME")"
  echo "GIT_EMAIL=$(q "$EMAIL")"
  echo "MAX_NEW_PRS_PER_DAY=$PRS"
  echo "MAX_NEW_ISSUES_PER_DAY=$PRS"
  echo "EXTRA_REPOS=$(q "$REPOS")"
  echo "LICENSES=$(q "$LICENSES_IN")"
  echo "EMAIL_TO=$(q "$EMAIL_TO_IN")"
} > local/config.sh
{
  echo "Account: $LOGIN."
  echo "- Quality beats count: one solid, well-tested PR is the goal of a run."
  echo "- Prefer projects in the languages and frameworks this account already uses (its own repos and merged PRs)."
  [[ -n "$INTERESTS" ]] && echo "- Interests: $INTERESTS"
  echo "- Never work in this account's own repos."
} > "local/account-$LOGIN.md"
[[ -f local/repo-rules.txt ]] || printf '%s\n' \
  "# Your own per-repo rules, same columns as repo-rules.txt; the strictest value wins. For example:" \
  "# some-org/*                  *  draft  no  no   I only want to work here by hand" > local/repo-rules.txt
echo
echo "Wrote local/config.sh, local/account-$LOGIN.md and local/repo-rules.txt."

# ---- 5. old comments: handle only the last 2 days, not years of history (reads GitHub, posts nothing)
if (( BASELINE )); then
  echo "Marking your older PR and issue comments as handled (keeping the last 2 days)..."
  ./3-handle-reviews.sh --account "$LOGIN" --baseline 2 >/dev/null 2>&1 \
    && grep -h "marked" data/logs/run.log | tail -n 1 | sed -E 's/^\[[^]]+\] reviews\[[^]]+\]: /  /' \
    || echo "  Couldn't read GitHub just now; run ./3-handle-reviews.sh --baseline 2 later."
fi

# ---- 6. schedule
if (( SCHEDULE )) && yesno "Run the jobs on a timer now?" y; then
  ./schedule.sh install || echo "Scheduling failed; fix the error above and run ./schedule.sh install."
else
  echo "Not scheduled. Run ./schedule.sh install when you're ready."
fi

# ---- 7. repos to work on: without merged PRs or --repos, new work has nothing to pick from until discovery runs
if (( DISCOVER )); then
  if yesno "Search for repos that fit you now? (Claude, about 5-15 minutes; follow it with ./watch.sh)" y; then
    if ./1-discover.sh --account "$LOGIN"; then
      echo "  $(GH_USER="$LOGIN" "$PY" helpers.py go-count) repo(s) to work on, listed in data/$LOGIN/repos.json"
    else
      echo "  Discovery didn't finish; see data/logs/activity.log. It runs again on the weekly schedule."
    fi
  fi
fi

cat <<EOF

Done. The jobs push code and post comments as $LOGIN by themselves, at most $PRS new PR(s) a day.
  ./run.sh discover                  find repos that fit you (Claude calls; also runs weekly)
  ./2-contribute.sh --list           repos new work would visit next, and the caps left
  ./3-handle-reviews.sh --list       comments the next pass would handle
  ./watch.sh                         follow what it does, live
  touch data/PAUSE                   pause everything (rm data/PAUSE to resume)
Daily digest: data/status/latest.md${EMAIL_TO_IN:+ (also emailed to $EMAIL_TO_IN)}
Community brief, once you have 3 merged PRs in a project: data/community/latest.md
  Optional: connect Slack, Discord or LinkedIn so it sees more (docs/connect-community-tools.md)
EOF
