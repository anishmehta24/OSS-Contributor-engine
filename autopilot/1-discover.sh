#!/usr/bin/env bash
# 1-discover.sh: have Claude find repos worth contributing to, one category per call, for each
# account's DISCOVERY_CATEGORIES (config.sh), following each account's rules.
# Results merge into data/<account>/repos.json, and 2-contribute.sh considers every "go" repo there.
# Scheduled weekly (Sunday 01:00); emails a short list of the new repos it found. A category may add a
# third field, "name|description|target", to change how many candidates one run looks for.
#
#   ./1-discover.sh                           # all accounts, categories older than DISCOVERY_MAX_AGE_DAYS
#   ./1-discover.sh --account octocat --force
#   ./1-discover.sh --account octocat fit

source "$(dirname "$0")/lib.sh"
parse_accounts "$@"
DISCOVERY_MAX_AGE_DAYS="${DISCOVERY_MAX_AGE_DAYS:-7}"
FORCE=0; ONLY=()
for a in "${ARGS[@]}"; do if [[ "$a" == "--force" ]]; then FORCE=1; else ONLY+=("$a"); fi; done

wait_lock work 120 || exit 0
start_day="$(date -u +%F)"   # repos.json stamps new repos with the UTC date
SUMMARY="$DATA/tmp-discovery-summary.txt"; : > "$SUMMARY"
for acct in "${ACCTS[@]}"; do
  use_account "$acct" || continue
  OUT_DIR="$ACC_DIR/discovery"; mkdir -p "$OUT_DIR"
  for entry in "${DISCOVERY_CATEGORIES[@]}"; do
    cat="${entry%%|*}"; rest="${entry#*|}"; desc="${rest%%|*}"
    target="15-25 candidates that are new to us"; [[ "$rest" == *"|"* ]] && target="${rest#*|}"
    if (( ${#ONLY[@]} )) && [[ ! " ${ONLY[*]} " =~ " $cat " ]]; then continue; fi
    out="$OUT_DIR/$cat.json"
    if (( !FORCE )) && py discovery-fresh "$out" "$DISCOVERY_MAX_AGE_DAYS"; then
      log "discover[$acct]: $cat is fresh, skipping"; continue
    fi
    log "discover[$acct]: $cat"
    py known-repos > "$ACC_DIR/tmp-known.txt"
    py no-new-work > "$ACC_DIR/tmp-no-new-work.txt"
    prompt="$(render "$ROOT/prompts/discover.md" \
      "CATEGORY=$cat" "CATEGORY_DESC=$desc" "TARGET=$target" "GH_USER=$acct" \
      "KNOWN_REPOS=@$ACC_DIR/tmp-known.txt" "NO_NEW_WORK=@$ACC_DIR/tmp-no-new-work.txt" "MACHINE=$MACHINE" "OUT_FILE=$out.new")"
    if run_claude "discover-$cat" "$prompt" "$out.new"; then
      mv "$out.new" "$out"
      py merge-discovery "$out"
    else
      log "discover[$acct]: $cat failed, moving on"
    fi
  done
  found="$(py discovery-new "$start_day")"
  [[ -n "$found" ]] && { echo "$acct"; echo "$found"; echo; } >> "$SUMMARY"
done
if [[ -s "$SUMMARY" ]]; then
  { echo "New repos found this week. go = new work will consider it; change a verdict in data/<account>/repos.json."; echo; cat "$SUMMARY"; } > "$SUMMARY.mail"
  notify "[oss-autopilot] new repos $(date +%F)" "$SUMMARY.mail"
fi
log "discover: finished. Review data/<account>/repos.json and flip any verdicts you disagree with."
