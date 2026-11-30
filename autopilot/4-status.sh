#!/usr/bin/env bash
# 4-status.sh: daily digest. Per account, only the last 24 h: PRs merged, opened and closed, who else
# commented (on its PRs, its issues, and @mentions) and what, and follow-ups sent on PRs idle STALE_DAYS+
# days (one Claude call per account). Then new needs-you items, one line each.
# Writes data/status/<date>.md + latest.md and emails it to EMAIL_TO.
#
#   ./4-status.sh                       # all accounts, with follow-ups and email
#   ./4-status.sh --no-ping --no-email  # counts only, posts nothing
#   ./4-status.sh --account X

source "$(dirname "$0")/lib.sh"
parse_accounts "$@"
PING=1; EMAIL=1
for a in "${ARGS[@]}"; do case "$a" in --no-ping) PING=0 ;; --no-email) EMAIL=0 ;; esac; done

(( PING )) && { wait_lock work 120 || exit 0; }
day="$(date +%Y-%m-%d)"; OUT_DIR="$DATA/status"; mkdir -p "$OUT_DIR"
OUT="$OUT_DIR/$day.md"
{ echo "oss-autopilot, last 24 h to $(date '+%d %b %H:%M')"; echo; } > "$OUT.tmp"

for acct in "${ACCTS[@]}"; do
  use_account "$acct" || continue
  md="$ACC_DIR/status.md"; stale="$ACC_DIR/stale.json"
  n="$(py status "$md" "$stale")" || { log "status[$acct]: counting failed"; continue; }
  log "status[$acct]: $n open PR(s) idle ${STALE_DAYS}+ days"
  if (( PING )) && ! paused "$acct" && (( n > 0 )); then
    c="$(py ping-candidates "$stale" "$ACC_DIR/ping-candidates.txt")"
    if (( c > 0 )); then
      f="$ACC_DIR/tmp-ping-result.json"
      prompt="$(render "$ROOT/prompts/ping.md" "GH_USER=$acct" "MAX_PINGS=$MAX_PINGS_PER_RUN" \
        "PING_COOLDOWN_DAYS=$PING_COOLDOWN_DAYS" "CANDIDATES=@$ACC_DIR/ping-candidates.txt" "OUT_FILE=$f")"
      run_claude "pings" "$prompt" "$f" && py record-pings "$f" "$md"
    fi
  fi
  { cat "$md"; echo; } >> "$OUT.tmp"
done

{
  # Only what's new and needs the user; drafts and the full list stay in data/needs-you.md.
  new="$(py needs-you-short)"
  [[ -n "$new" ]] && { echo "Needs you:"; echo "$new"; echo; }
  paused && echo "ALL JOBS PAUSED (data/PAUSE exists)"
} >> "$OUT.tmp"
mv "$OUT.tmp" "$OUT"; cp "$OUT" "$OUT_DIR/latest.md"
log "status: wrote $OUT"

if (( EMAIL )); then
  notify "[oss-autopilot] status $day" "$OUT" && py mark-digest
fi
exit 0
