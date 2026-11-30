#!/usr/bin/env bash
# 2-contribute.sh: new work, one account after the other.
# Caps per account: MAX_NEW_PRS_PER_DAY / MAX_NEW_ISSUES_PER_DAY over a rolling 24 h window
# (counted on GitHub, so PRs opened by hand count too), MAX_CLAIMS_PER_DAY, MAX_PRS_PER_RUN.
# One Claude call per repo, so a crash or limit only loses that repo.
#
#   ./2-contribute.sh                              # all accounts
#   ./2-contribute.sh --account octocat            # one account
#   ./2-contribute.sh --list                       # caps left + repo order, changes nothing
#   ./2-contribute.sh --account X owner/repo ...   # only these repos (every cap still applies)

source "$(dirname "$0")/lib.sh"
parse_accounts "$@"
LIST=0; ONLY=()
for a in "${ARGS[@]}"; do if [[ "$a" == "--list" ]]; then LIST=1; else ONLY+=("$a"); fi; done

contribute_account() {
  local acct="$1" RUN left ileft cleft prs=0 visited=0 line f prompt maxp repo open m60 mall score
  RUN="$ACC_DIR/runs/$(date +%Y%m%d-%H%M%S)"; mkdir -p "$RUN"
  left="$(py daily-left pr)"; ileft="$(py daily-left issue)"; cleft="$(py claims-left)"
  log "contribute[$acct]: left in the 24 h window: $left PR(s), $ileft issue(s), $cleft claim(s)"
  if (( LIST )); then
    printf '  %-45s %5s %10s %10s %6s\n' repo open merged_60d merged_all score
    py pick-repos | head -15 | awk -F'\t' '{printf "  %-45s %5s %10s %10s %6s\n", $1, $2, $3, $4, $5}'
    return
  fi
  (( left > 0 )) || { log "contribute[$acct]: daily PR cap reached, nothing to do"; return; }

  # ---- phase 1: earlier claims that got an answer
  py pending-claims > "$RUN/claims.jsonl"
  while IFS= read -r line <&3; do
    [[ -z "$line" ]] && continue
    (( prs < MAX_PRS_PER_RUN && left > 0 )) && maxp=1 || maxp=0
    local issue; issue="$("$PYTHON" -c 'import json,sys; print(json.loads(sys.argv[1])["issue"])' "$line")"
    log "contribute[$acct]: claim follow-up $issue"
    f="$RUN/claim-$(echo "$issue" | tr '/:#' '___').json"
    prompt="$("$PYTHON" - "$line" "$f" "$maxp" <<'EOF'
import json, os, subprocess, sys
c, out, maxp = json.loads(sys.argv[1]), sys.argv[2], sys.argv[3]
subprocess.run([sys.executable, os.path.join(os.environ["ROOT"], "helpers.py"), "render",
    os.path.join(os.environ["ROOT"], "prompts", "claim-followup.md"),
    f"ISSUE_URL={c['issue']}", f"CLAIM_URL={c['claim']}", f"CLAIM_DATE={c['at']}",
    f"ASSIGNEES={c['assignees']}", f"GH_USER={os.environ['GH_USER']}", f"MAX_PRS={maxp}",
    f"WORK_DIR={os.environ['WORK_DIR']}", f"OUT_FILE={out}"])
EOF
)"
    if run_claude "claim" "$prompt" "$f"; then
      prs=$((prs + $(py record-claim "$f")))
      left="$(py daily-left pr)"
    fi
  done 3< "$RUN/claims.jsonl"

  # ---- phase 2: new work, repo by repo
  if (( ${#ONLY[@]} )); then
    for repo in "${ONLY[@]}"; do printf '%s\t?\t?\t?\t0\n' "$repo"; done > "$RUN/repos.tsv"
  else
    py pick-repos > "$RUN/repos.tsv"
  fi
  log "contribute[$acct]: $(wc -l < "$RUN/repos.tsv") repo(s) eligible, visiting up to $MAX_REPOS_PER_RUN"
  if [[ ! -s "$RUN/repos.tsv" && ! -s "$ACC_DIR/repos.json" ]]; then
    log "contribute[$acct]: nothing to work on yet: no merged PRs, EXTRA_REPOS or discovered repos. Run ./run.sh discover"
  fi

  while IFS=$'\t' read -r repo open m60 mall score <&3; do
    (( prs >= MAX_PRS_PER_RUN )) && { log "contribute[$acct]: reached $MAX_PRS_PER_RUN PR(s) for this run"; break; }
    (( left > 0 )) || { log "contribute[$acct]: daily PR cap reached"; break; }
    (( visited >= MAX_REPOS_PER_RUN )) && break
    [[ -z "$repo" ]] && continue
    visited=$((visited + 1))
    log "contribute[$acct]: $repo (open $open, merged 60d $m60, all $mall)"
    f="$RUN/${repo//\//_}.json"
    mapfile -t ctx < <(py repo-context "$repo")
    prompt="$(render "$ROOT/prompts/contribute.md" "${ctx[@]}" "REPO=$repo" "GH_USER=$acct" \
      "MAX_PRS=1" "MAX_ISSUES=$(( ileft > 0 ? 1 : 0 ))" "MAX_CLAIMS=$(( cleft > 0 ? 1 : 0 ))" \
      "MERGED_60D=$m60" "MERGED_ALL=$mall" "WORK_DIR=$WORK_DIR" "OUT_FILE=$f")"
    if run_claude "contribute-$repo" "$prompt" "$f"; then
      read -r p c u < <(py record-contribution "$f")
      prs=$((prs + p))
      log "contribute[$acct]: $repo -> $p PR(s), $c claim(s)"
      notify_urgent "$u"
    fi
    left="$(py daily-left pr)"; ileft="$(py daily-left issue)"; cleft="$(py claims-left)"
  done 3< "$RUN/repos.tsv"

  log "contribute[$acct]: done, $prs PR(s) this run. Log: $ACC_DIR/actions.jsonl"
}

(( LIST )) || wait_lock work 120 || exit 0
for acct in "${ACCTS[@]}"; do
  if paused "$acct"; then log "contribute[$acct]: paused"; continue; fi
  use_account "$acct" || continue
  contribute_account "$acct"
done
[[ -s "$DATA/needs-you.md" ]] && log "contribute: things waiting on you are in data/needs-you.md"
exit 0
