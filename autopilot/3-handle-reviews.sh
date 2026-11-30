#!/usr/bin/env bash
# 3-handle-reviews.sh: for each account, find open PRs with new comments, bot reviews, merge
# conflicts or red CI, issues it opened with new comments, and @mentions; handle each one
# (one Claude call per item). Repos marked "draft" in the repo rules (CGAL, Kubeflow, ...) and
# frozen repos never get a post: the proposed reply goes to data/needs-you.md instead.
#
#   ./3-handle-reviews.sh                  # one pass, all accounts
#   ./3-handle-reviews.sh --account X      # one account
#   ./3-handle-reviews.sh --list           # show what would be handled, change nothing
#   ./3-handle-reviews.sh --baseline       # mark everything queued right now as handled
#   ./3-handle-reviews.sh --baseline 2     # same, but keep items with a human comment from the last 2 days
#   ./3-handle-reviews.sh --loop           # a pass every REVIEW_INTERVAL_HOURS, forever

source "$(dirname "$0")/lib.sh"
parse_accounts "$@"
MODE="once"; KEEP_DAYS=0
for a in "${ARGS[@]}"; do
  case "$a" in --list) MODE=list ;; --loop) MODE=loop ;; --baseline) MODE=baseline ;; [0-9]*) KEEP_DAYS="$a" ;; esac
done

POST_TEXT="Post mode: reply, push and update the PR yourself, following every rule."
DRAFT_TEXT="Draft mode: read and analyse everything, and prepare code changes locally if useful, but do NOT push, post, edit, react, label or request reviews on GitHub. Put each reply you would post into needs_user as {url, what, draft}, and describe any code change in what."

review_account() {
  local acct="$1" q n i f url mode prompt u max
  q="$ACC_DIR/review-queue.json"
  n="$(py review-queue "$q")" || { log "reviews[$acct]: could not build the queue"; return; }
  log "reviews[$acct]: $n item(s) need attention"
  case "$MODE" in
    list) py queue-list "$q"; return ;;
    baseline) log "reviews[$acct]: marked $(py baseline "$q" "$KEEP_DAYS") of $n item(s) as handled"; return ;;
  esac
  max=$(( n < MAX_REVIEW_ITEMS_PER_PASS ? n : MAX_REVIEW_ITEMS_PER_PASS ))
  for (( i = 0; i < max; i++ )); do
    url="$(py queue-item "$q" "$i" url)"; mode="$(py queue-item "$q" "$i" mode)"
    log "reviews[$acct]: $url ($mode)"
    py queue-item "$q" "$i" activity > "$ACC_DIR/tmp-activity.txt"
    py queue-item "$q" "$i" reasons > "$ACC_DIR/tmp-reasons.txt"
    py queue-item "$q" "$i" rule_note > "$ACC_DIR/tmp-rule.txt"
    f="$ACC_DIR/tmp-review-result.json"
    prompt="$(render "$ROOT/prompts/review.md" \
      "URL=$url" "KIND=$(py queue-item "$q" "$i" kind)" "TITLE=$(py queue-item "$q" "$i" title)" \
      "REPO=$(py queue-item "$q" "$i" repo)" "NUMBER=$(py queue-item "$q" "$i" number)" \
      "MODE=$mode" "MODE_TEXT=$([[ "$mode" == draft ]] && echo "$DRAFT_TEXT" || echo "$POST_TEXT")" \
      "RULE_NOTE=@$ACC_DIR/tmp-rule.txt" "REASONS=@$ACC_DIR/tmp-reasons.txt" \
      "NEW_ACTIVITY=@$ACC_DIR/tmp-activity.txt" "GH_USER=$acct" "WORK_DIR=$WORK_DIR" "OUT_FILE=$f")"
    if run_claude "review-$(py queue-item "$q" "$i" key)" "$prompt" "$f"; then
      u="$(py record-review "$q" "$i" "$f")"
      notify_urgent "$u"
    fi
  done
  (( n > max )) && log "reviews[$acct]: $((n - max)) item(s) left for the next pass"
}

one_pass() {
  [[ "$MODE" == list ]] || wait_lock work 90 || return 0
  for acct in "${ACCTS[@]}"; do
    if paused "$acct" && [[ "$MODE" != list ]]; then log "reviews[$acct]: paused"; continue; fi
    use_account "$acct" || continue
    review_account "$acct"
  done
  [[ "$MODE" == list ]] || release_lock work
  [[ -s "$DATA/needs-you.md" && "$MODE" != list ]] && log "reviews: things waiting on you are in data/needs-you.md"
  return 0
}

if [[ "$MODE" == loop ]]; then
  MODE=once
  secs="$("$PYTHON" -c "print(int(float('$REVIEW_INTERVAL_HOURS') * 3600))")"
  while true; do one_pass; log "reviews: next pass in $REVIEW_INTERVAL_HOURS h"; sleep "$secs"; done
else
  one_pass
fi
