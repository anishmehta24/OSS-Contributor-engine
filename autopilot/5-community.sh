#!/usr/bin/env bash
# 5-community.sh: community notes and a daily brief, one account after the other.
# A project becomes a "community" once the account has COMMUNITY_MIN_MERGED merged PRs there (or it is in
# COMMUNITY_REPOS / FOCUS_REPOS). Per community, one Claude call keeps a profile (channels, meetings, people,
# what maintainers want), writes the day's notes, and suggests 0-3 things for YOU to do, with drafts.
# It reads GitHub, the web, and Slack, Discord and LinkedIn when those MCP servers are connected
# (docs/connect-community-tools.md). It posts nothing: these runs only get read-only tools.
#
#   ./5-community.sh                                 # all accounts, communities that are due
#   ./5-community.sh --list                          # every community, its stage and last visit; no Claude
#   ./5-community.sh --account X owner owner/repo    # only these communities (owner, or owner/repo for big orgs)

source "$(dirname "$0")/lib.sh"
parse_accounts "$@"
LIST=0; ONLY=()
for a in "${ARGS[@]}"; do if [[ "$a" == "--list" ]]; then LIST=1; else ONLY+=("$a"); fi; done
export COMMUNITY_STAGES COMMUNITY_SPLIT_OWNERS COMMUNITY_REVISIT_DAYS COMMUNITY_SLACK_SERVERS \
  COMMUNITY_DISCORD_SERVERS COMMUNITY_LINKEDIN_SERVER COMMUNITY_LINKEDIN_LOOKUPS

# Same claude arguments as the other jobs, but only the tools that read: --permission-mode dontAsk turns down
# every tool not in --allowedTools, so a Slack, Discord or LinkedIn tool that sends can't run.
community_args() {
  local a=() i
  for (( i = 0; i < ${#CLAUDE_ARGS[@]}; i++ )); do
    case "${CLAUDE_ARGS[i]}" in
      --permission-mode) a+=(--permission-mode dontAsk); i=$((i + 1)) ;;
      --model) i=$((i + 1)); a+=(--model "${COMMUNITY_MODEL:-${CLAUDE_ARGS[i]}}") ;;
      *) a+=("${CLAUDE_ARGS[i]}") ;;
    esac
  done
  [[ -n "$COMMUNITY_MODEL" && " ${CLAUDE_ARGS[*]} " != *" --model "* ]] && a+=(--model "$COMMUNITY_MODEL")
  a+=(--allowedTools "$(py community-tools allow)" --disallowedTools "$(py community-tools deny)")
  CLAUDE_ARGS=("${a[@]}")
}

(( LIST )) || wait_lock work 120 || exit 0
RUN_BRIEF="$DATA/tmp-community-brief.txt"; : > "$RUN_BRIEF"
for acct in "${ACCTS[@]}"; do
  if paused "$acct"; then log "community[$acct]: paused"; continue; fi
  use_account "$acct" || continue
  export COMMUNITY_SOURCES COMMUNITY_REPOS COMMUNITY_MIN_MERGED COMMUNITY_MAX_PER_RUN
  if (( LIST )); then
    echo "$acct (sources: $COMMUNITY_SOURCES)"
    printf '  %-44s %6s %10s %5s  %-18s %s\n' community merged merged_60d open stage last_visit
    py community-list all | awk -F'\t' '{printf "  %-44s %6s %10s %5s  %-18s %s\n", $1, $2, $3, $4, $5, $6}'
    continue
  fi
  community_args
  RUN="$ACC_DIR/runs/community-$(date +%Y%m%d-%H%M%S)"; mkdir -p "$RUN"
  if (( ${#ONLY[@]} )); then printf '%s\n' "${ONLY[@]}" > "$RUN/due.txt"
  else py community-list due | cut -f1 > "$RUN/due.txt"; fi
  log "community[$acct]: $(grep -c . "$RUN/due.txt") community(ies) to visit: $(tr '\n' ' ' < "$RUN/due.txt")"
  while IFS= read -r key <&3; do
    [[ -z "$key" ]] && continue
    paused "$acct" && break
    f="$RUN/$(echo "$key" | tr '/:' '__').json"
    mapfile -t ctx < <(py community-context "$key")
    (( ${#ctx[@]} )) || { log "community[$acct]: $key: couldn't build its context, skipping"; continue; }
    prompt="$(render "$ROOT/prompts/community.md" "${ctx[@]}" "GH_USER=$acct" "OUT_FILE=$f")"
    if run_claude "community-$key" "$prompt" "$f"; then
      u="$(py record-community "$f" "$key" "$RUN_BRIEF")"
      log "community[$acct]: $key done"
      notify_urgent "$u"
    else
      log "community[$acct]: $key failed, moving on"
    fi
  done 3< "$RUN/due.txt"
done
(( LIST )) && exit 0

if [[ -s "$RUN_BRIEF" ]]; then
  log "community: brief in data/community/latest.md"
  if [[ "$COMMUNITY_EMAIL" == 1 ]]; then
    { echo "What you could do in your open source communities today. The autopilot posts nothing there; you do."
      echo; cat "$RUN_BRIEF"; } > "$RUN_BRIEF.mail"
    notify "[oss-autopilot] community brief $(date +%F)" "$RUN_BRIEF.mail"
  fi
fi
exit 0
