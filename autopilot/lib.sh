# Shared helpers, sourced by the scripts.
set -uo pipefail

if (( BASH_VERSINFO[0] < 4 || (BASH_VERSINFO[0] == 4 && BASH_VERSINFO[1] < 4) )); then
  echo "oss-autopilot needs bash 4.4 or newer (this is $BASH_VERSION). On macOS: brew install bash" >&2
  exit 1
fi

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$ROOT/config.sh"

# python3 on macOS/Linux, python on Windows (where python3 is often a Microsoft Store stub that doesn't run).
find_python() {
  local c
  for c in python3 python; do
    if command -v "$c" >/dev/null 2>&1 && "$c" -c 'import sys; sys.exit(sys.version_info < (3, 8))' >/dev/null 2>&1; then
      echo "$c"; return 0
    fi
  done
  return 1
}
PYTHON="${PYTHON:-$(find_python)}" || { echo "oss-autopilot needs Python 3.8 or newer on the PATH" >&2; exit 1; }

DATA="$ROOT/data"
LOG_DIR="$DATA/logs"
mkdir -p "$DATA" "$LOG_DIR" "$WORK_DIR"
export PYTHONIOENCODING=utf-8 PYTHONUTF8=1 ROOT WORK_DIR EXCLUDE_OWNERS PYTHON
export MAX_NEW_PRS_PER_DAY MAX_NEW_ISSUES_PER_DAY MAX_CLAIMS_PER_DAY MAX_OPEN_PRS_PER_REPO \
  REPO_COOLDOWN_DAYS CLAIM_EXPIRY_DAYS MENTION_LOOKBACK_DAYS STALE_DAYS PING_COOLDOWN_DAYS MAX_PINGS_PER_RUN
# Caps an account may override in account_settings. Keep the shared values so every account starts from them
# (otherwise one account's override would carry over to the next account in the same run).
PER_ACCOUNT_VARS=(MAX_NEW_PRS_PER_DAY MAX_NEW_ISSUES_PER_DAY MAX_CLAIMS_PER_DAY MAX_PRS_PER_RUN REPO_COOLDOWN_DAYS
  GIT_NAME GIT_EMAIL LICENSES EXTRA_REPOS)
for _v in "${PER_ACCOUNT_VARS[@]}"; do printf -v "BASE_$_v" '%s' "${!_v}"; done
BASE_DISCOVERY_CATEGORIES=("${DISCOVERY_CATEGORIES[@]}")

# Windows Python ends lines with \r\n; strip the \r so $(py ...) values work in (( )) and comparisons.
py() { "$PYTHON" "$ROOT/helpers.py" "$@" | tr -d '\r'; }
# activity.log = every job step plus every step Claude takes (tail it with ./watch.sh).
ACTIVITY="$LOG_DIR/activity.log"
if [[ -f "$ACTIVITY" ]] && (( $(wc -c < "$ACTIVITY") > 20000000 )); then mv -f "$ACTIVITY" "$ACTIVITY.1"; fi
# Raw per-call Claude output older than 30 days is deleted.
find "$LOG_DIR" -maxdepth 1 -type f \( -name '20*.json' -o -name '20*.jsonl' -o -name '20*.stderr' \) -mtime +30 -delete 2>/dev/null
log() { echo "[$(date '+%Y-%m-%d %H:%M:%S')] $*" | tee -a "$LOG_DIR/run.log" "$ACTIVITY"; }
render() { py render "$@"; }

# Pause everything with `touch data/PAUSE`, one account with `touch data/PAUSE-<login>`.
paused() { [[ -e "$DATA/PAUSE" || -e "$DATA/PAUSE-${1:-none}" ]]; }

# Accounts to work on: --account X (repeatable), else ACCOUNTS, else the account gh is signed in as.
# Sets ACCTS and leaves the other arguments in ARGS.
parse_accounts() {
  ACCTS=(); ARGS=()
  while (( $# )); do
    if [[ "$1" == "--account" ]]; then ACCTS+=("$2"); shift 2; else ARGS+=("$1"); shift; fi
  done
  (( ${#ACCTS[@]} )) || ACCTS=("${ACCOUNTS[@]}")
  if (( ${#ACCTS[@]} == 0 )); then
    local me; me="$(gh api user --jq .login 2>/dev/null | tr -d '\r')"
    [[ -n "$me" ]] || { log "no account: set ACCOUNTS in local/config.sh or sign in with gh auth login"; exit 1; }
    ACCTS=("$me")
  fi
}

# use_account <login>: point gh, git and claude at one account without touching `gh auth switch`.
use_account() {
  local acct="$1" tok who
  unset GH_TOKEN
  tok="$(gh auth token -u "$acct" 2>/dev/null)" || { log "no gh token for $acct"; return 1; }
  [[ -n "$tok" ]] || { log "no gh token for $acct"; return 1; }
  export GH_TOKEN="$tok" GH_USER="$acct"
  who="$(gh api user --jq .login 2>/dev/null)"
  [[ "$who" == "$acct" ]] || { log "token for $acct resolves to '$who', skipping"; return 1; }
  local v b
  for v in "${PER_ACCOUNT_VARS[@]}"; do b="BASE_$v"; printf -v "$v" '%s' "${!b}"; done
  DISCOVERY_CATEGORIES=("${BASE_DISCOVERY_CATEGORIES[@]}")
  account_settings "$acct" || return 1
  [[ -n "$GIT_NAME" ]] || GIT_NAME="$(git config --global user.name)"
  [[ -n "$GIT_EMAIL" ]] || GIT_EMAIL="$(git config --global user.email)"
  [[ -n "$GIT_NAME" && -n "$GIT_EMAIL" ]] || { log "no git identity for $acct: set GIT_NAME and GIT_EMAIL in local/config.sh"; return 1; }
  export LICENSES EXTRA_REPOS
  export GIT_AUTHOR_NAME="$GIT_NAME" GIT_AUTHOR_EMAIL="$GIT_EMAIL" \
         GIT_COMMITTER_NAME="$GIT_NAME" GIT_COMMITTER_EMAIL="$GIT_EMAIL"
  ACC_DIR="$DATA/$acct"; mkdir -p "$ACC_DIR"
  # The account's own rules (local/account-<login>.md, written by setup.sh), else the generic ones.
  local rules="$ROOT/local/account-$acct.md" notes="$ROOT/prompts/notes-none.md" extra=""
  [[ -f "$rules" ]] || rules="$ROOT/prompts/account-default.md"
  [[ -n "$NOTES_DIR" ]] && notes="$ROOT/prompts/notes.md"
  [[ -f "$ROOT/local/voice.md" ]] && extra="@$ROOT/local/voice.md"
  [[ -n "${MACHINE:-}" ]] || MACHINE="$(py machine)"
  # Blocks first, so the {{...}} inside them are filled by the pairs after.
  VOICE="$(render "$ROOT/prompts/voice.md" "ACCOUNT_RULES=@$rules" "NOTES=@$notes" "EXTRA_VOICE=$extra" \
    "GH_USER=$acct" "GIT_NAME=$GIT_NAME" "GIT_EMAIL=$GIT_EMAIL" "WORK_DIR=$WORK_DIR" \
    "NOTES_DIR=$NOTES_DIR" "MACHINE=$MACHINE")"
  CLAUDE_ARGS=()
  [[ -n "$MODEL" ]] && CLAUDE_ARGS+=(--model "$MODEL")
  [[ -n "$FALLBACK_MODEL" ]] && CLAUDE_ARGS+=(--fallback-model "$FALLBACK_MODEL")
  CLAUDE_ARGS+=(--permission-mode bypassPermissions --output-format stream-json --verbose
    --settings "$ROOT/claude-settings.json"
    --append-system-prompt "$VOICE" --add-dir "$WORK_DIR" --add-dir "$DATA")
  [[ -n "${MAX_BUDGET_PER_CALL:-}" ]] && CLAUDE_ARGS+=(--max-budget-usd "$MAX_BUDGET_PER_CALL")
  return 0
}

# One instance per lock name; every lock taken is released on exit.
LOCKS=()
JOB_NAME="$(basename "$0" .sh)"
log "=== $JOB_NAME start"
trap 'rc=$?; for l in "${LOCKS[@]}"; do rmdir "$l" 2>/dev/null; done; log "=== $JOB_NAME end (exit $rc)"' EXIT
take_lock() {
  local l="$DATA/.lock-$1"
  if mkdir "$l" 2>/dev/null; then LOCKS+=("$l"); return 0; fi
  # A lock older than 12 h is from a run that died.
  if [[ -n "$(find "$l" -maxdepth 0 -mmin +720 2>/dev/null)" ]]; then
    rmdir "$l" 2>/dev/null && mkdir "$l" 2>/dev/null && { LOCKS+=("$l"); return 0; }
  fi
  log "$1 is already running (remove $l if it is stale)"; return 1
}
release_lock() { rmdir "$DATA/.lock-$1" 2>/dev/null; }
# wait_lock <name> <minutes>: like take_lock, but waits for a running job to finish first.
wait_lock() {
  local end=$(( $(date +%s) + $2 * 60 ))
  until take_lock "$1" 2>/dev/null; do
    (( $(date +%s) >= end )) && { log "gave up waiting for the $1 lock after $2 min"; return 1; }
    sleep 60
  done
}

# run_claude <label> <prompt> <result_file>
# Runs claude headless from CLAUDE_CWD (default WORK_DIR). If it exits without writing a
# valid JSON result file, resumes the same session and tells it to finish. Waits out usage limits.
run_claude() {
  local label="$1" prompt="$2" result="$3" cwd="${CLAUDE_CWD:-$WORK_DIR}"
  local stamp; stamp="$(date +%Y%m%d-%H%M%S)"
  local out="$LOG_DIR/$stamp-${GH_USER}-${label//[\/#:]/_}"
  local sid="" try=0 rc
  rm -f "$result"
  while (( try <= MAX_RESUMES )); do
    if [[ -z "$sid" ]]; then
      (cd "$cwd" && claude -p "$prompt" "${CLAUDE_ARGS[@]}" < /dev/null) 2>> "$out.stderr" \
        | "$PYTHON" "$ROOT/helpers.py" stream-log "$GH_USER $label" "$out.$try.jsonl" "$ACTIVITY"
      rc=${PIPESTATUS[0]}
    else
      (cd "$cwd" && claude -p "You stopped before finishing. Check what is already done (don't redo it), finish the remaining steps, and write the result file $result. Do not stop before it is written." \
        --resume "$sid" "${CLAUDE_ARGS[@]}" < /dev/null) 2>> "$out.stderr" \
        | "$PYTHON" "$ROOT/helpers.py" stream-log "$GH_USER $label (resume $try)" "$out.$try.jsonl" "$ACTIVITY"
      rc=${PIPESTATUS[0]}
    fi
    (( rc != 0 )) && [[ -s "$out.stderr" ]] && log "  $label: claude exit $rc: $(tail -n 1 "$out.stderr" | cut -c1-200)"
    if py valid-json "$result"; then return 0; fi

    if grep -qiE 'usage limit|rate limit|overloaded|529|429' "$out.$try.jsonl" "$out.stderr" 2>/dev/null; then
      log "  $label: hit a usage/rate limit, sleeping ${RATE_LIMIT_SLEEP}s"
      sleep "$RATE_LIMIT_SLEEP"
    fi
    local new_sid; new_sid="$(py session-id "$out.$try.jsonl")"
    [[ -n "$new_sid" ]] && sid="$new_sid"
    try=$((try + 1))
    (( try <= MAX_RESUMES )) && log "  $label: no result yet (exit $rc), resuming (attempt $try/$MAX_RESUMES)"
  done
  log "  $label: gave up after $MAX_RESUMES resumes, see $out.*"
  return 1
}

# notify <subject> <body_file>: email EMAIL_TO through the EMAIL_TOOL MCP tool (no other tools allowed).
notify() {
  [[ -n "${EMAIL_TO:-}" && -s "$2" ]] || return 0
  local prompt out="$LOG_DIR/$(date +%Y%m%d-%H%M%S)-notify.json"
  prompt="$(render "$ROOT/prompts/notify.md" "TO=$EMAIL_TO" "SUBJECT=$1" "BODY=@$2")"
  if (cd "${CLAUDE_CWD:-$WORK_DIR}" && env -u GH_TOKEN claude -p "$prompt" --model "$NOTIFY_MODEL" --permission-mode dontAsk \
       --allowedTools "$EMAIL_TOOL" --output-format json --no-session-persistence < /dev/null) > "$out" 2>&1 \
     && "$PYTHON" -c 'import json,sys; sys.exit(json.load(open(sys.argv[1],encoding="utf-8")).get("result","").strip() != "SENT")' "$out"; then
    log "notify: sent '$1' to $EMAIL_TO"; return 0
  fi
  log "notify: sending failed ($("$PYTHON" -c 'import json,sys; print(json.load(open(sys.argv[1],encoding="utf-8")).get("result","")[:160])' "$out" 2>/dev/null)), see $out"; return 1
}

# notify_urgent <count>: email the newest URGENT needs-you items right away.
notify_urgent() {
  (( ${1:-0} > 0 )) || return 0
  local f="$DATA/tmp-urgent.txt"
  { echo "oss-autopilot stopped in a repo and needs you. The repo is frozen until you decide (data/frozen.txt)."; echo
    grep -A8 'URGENT' "$DATA/needs-you.md" | tail -n 40; } > "$f"
  notify "[oss-autopilot] URGENT: a maintainer needs you" "$f"
}
