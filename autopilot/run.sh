#!/usr/bin/env bash
# run.sh <reviews|contribute|status|discover|community> [args]: entry point for Task Scheduler and cron.
# Appends everything to data/logs/cron.log.
cd "$(dirname "$0")" || exit 1
# cron starts jobs with a bare PATH; schedule.sh saves the real one here (macOS and Linux only).
[[ -f local/env.sh ]] && source local/env.sh
job="${1:-}"; shift || true
case "$job" in
  reviews) script=3-handle-reviews.sh ;;
  contribute) script=2-contribute.sh ;;
  status) script=4-status.sh ;;
  discover) script=1-discover.sh ;;
  community) script=5-community.sh ;;
  *) mkdir -p data/logs; echo "=== $(date '+%F %T') unknown job '$job' (usage: run.sh reviews|contribute|status|discover|community)" >> data/logs/cron.log; exit 2 ;;
esac
mkdir -p data/logs
{
  echo "=== $(date '+%F %T') $job start"
  ./"$script" "$@"
  echo "=== $(date '+%F %T') $job exit $?"
} >> data/logs/cron.log 2>&1
