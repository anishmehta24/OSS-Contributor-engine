#!/usr/bin/env bash
# schedule.sh install|remove|show [--dry-run]: run the jobs on a timer, at the times set in config.sh
# (REVIEW_EVERY_HOURS or REVIEW_TIMES, CONTRIBUTE_TIMES, STATUS_TIME, COMMUNITY_TIME, DISCOVER_AT, EXTRA_JOBS).
#   Windows:       Task Scheduler, folder \oss-autopilot\ (through schedule.ps1 and hidden.vbs). Runs only while
#                  you are logged in; a run missed while the laptop slept starts when it wakes.
#   macOS, Linux:  your crontab, lines tagged "# oss-autopilot[<this folder>]". A run missed while the machine
#                  slept is skipped, and the next one runs as usual.
# --dry-run prints what would be scheduled and changes nothing.
set -uo pipefail
if (( BASH_VERSINFO[0] < 4 || (BASH_VERSINFO[0] == 4 && BASH_VERSINFO[1] < 4) )); then
  echo "oss-autopilot needs bash 4.4 or newer (this is $BASH_VERSION). On macOS: brew install bash" >&2
  exit 1
fi
ROOT="$(cd "$(dirname "$0")" && pwd)"
source "$ROOT/config.sh"

action="${1:-show}"; DRY=0
[[ "${2:-}" == "--dry-run" ]] && DRY=1
[[ "$action" =~ ^(install|remove|show)$ ]] || { echo "usage: ./schedule.sh install|remove|show [--dry-run]" >&2; exit 2; }
FOLDER="${SCHEDULE_FOLDER:-\\oss-autopilot\\}"
TAG="# oss-autopilot[$ROOT]"

die() { echo "schedule.sh: $*" >&2; exit 1; }
check_time() { [[ "$1" =~ ^([01][0-9]|2[0-3]):[0-5][0-9]$ ]] || die "'$1' is not a HH:MM time (in $2)"; }

# One job per line: name<TAB>trigger<TAB>job and arguments. Triggers: "every Nh", "daily HH:MM", "weekly Day HH:MM".
jobs_list() {
  local t n a e day
  if [[ -n "${REVIEW_TIMES:-}" ]]; then   # fixed daily times, e.g. to skip hours when the computer is off
    for t in $REVIEW_TIMES; do
      check_time "$t" REVIEW_TIMES
      n="${t%%:*}"; [[ "${t#*:}" == 00 ]] || n="${t//:/}"   # reviews-10 for 10:00, reviews-1030 for 10:30
      printf 'reviews-%s\tdaily %s\treviews\n' "$n" "$t"
    done
  else
    [[ "$REVIEW_EVERY_HOURS" =~ ^([1-9]|1[0-9]|2[0-3])$ ]] || die "REVIEW_EVERY_HOURS must be 1-23"
    printf 'reviews\tevery %sh\treviews\n' "$REVIEW_EVERY_HOURS"
  fi
  for t in $CONTRIBUTE_TIMES; do
    check_time "$t" CONTRIBUTE_TIMES
    n="${t%%:*}"; [[ "${t#*:}" == 00 ]] || n="${t//:/}"   # contribute-10 for 10:00, contribute-1030 for 10:30
    printf 'contribute-%s\tdaily %s\tcontribute\n' "$n" "$t"
  done
  if [[ -n "$STATUS_TIME" ]]; then check_time "$STATUS_TIME" STATUS_TIME; printf 'status\tdaily %s\tstatus\n' "$STATUS_TIME"; fi
  if [[ -n "${COMMUNITY_TIME:-}" ]]; then
    check_time "$COMMUNITY_TIME" COMMUNITY_TIME; printf 'community\tdaily %s\tcommunity\n' "$COMMUNITY_TIME"
  fi
  if [[ -n "$DISCOVER_AT" ]]; then
    read -r day t <<< "$DISCOVER_AT"
    [[ "$day" =~ ^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)$ ]] || die "DISCOVER_AT must look like 'Sun 01:00'"
    check_time "$t" DISCOVER_AT
    printf 'discover-weekly\tweekly %s %s\tdiscover\n' "$day" "$t"
  fi
  for e in "${EXTRA_JOBS[@]}"; do
    IFS='|' read -r n t a <<< "$e"
    [[ "$n" =~ ^[A-Za-z0-9_-]+$ && -n "$a" ]] || die "EXTRA_JOBS entry '$e' must be name|HH:MM|job args or name|Day HH:MM|job args"
    if [[ "$t" == *" "* ]]; then   # "Wed 01:00" = weekly on that day
      read -r day t <<< "$t"
      [[ "$day" =~ ^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)$ ]] || die "EXTRA_JOBS entry '$e': the day must be Mon..Sun"
      check_time "$t" EXTRA_JOBS
      printf '%s\tweekly %s %s\t%s\n' "$n" "$day" "$t" "$a"
    else
      check_time "$t" EXTRA_JOBS
      printf '%s\tdaily %s\t%s\n' "$n" "$t" "$a"
    fi
  done
}

case "$(uname -s)" in MINGW* | MSYS* | CYGWIN*) WINDOWS=1 ;; *) WINDOWS=0 ;; esac
JOBS="$(jobs_list)" || exit 1

if (( WINDOWS )); then
  mkdir -p "$ROOT/data"
  printf '%s\n' "$JOBS" > "$ROOT/data/schedule-jobs.tsv"
  bash_exe="$(cygpath -w /)bin\\bash.exe"
  if (( DRY )); then
    echo "Would $action these Task Scheduler jobs in $FOLDER (Git Bash: $bash_exe):"
    printf '%s\n' "$JOBS" | awk -F'\t' '{printf "  %-22s %-16s run.sh %s\n", $1, $2, $3}'
    exit 0
  fi
  powershell.exe -NoProfile -ExecutionPolicy Bypass -File "$(cygpath -w "$ROOT/schedule.ps1")" \
    -Action "$action" -JobsFile "$(cygpath -w "$ROOT/data/schedule-jobs.tsv")" -Bash "$bash_exe" -Folder "$FOLDER" \
    | tr -d '\r'
  exit "${PIPESTATUS[0]}"
fi

# ---- macOS and Linux: crontab
command -v crontab >/dev/null || die "crontab not found (Linux: install the cron package)"
dow() { case "$1" in Sun) echo 0 ;; Mon) echo 1 ;; Tue) echo 2 ;; Wed) echo 3 ;; Thu) echo 4 ;; Fri) echo 5 ;; Sat) echo 6 ;; esac; }
cron_lines() {
  local name trig args kind a b when
  while IFS=$'\t' read -r name trig args; do
    read -r kind a b <<< "$trig"
    case "$kind" in
      every) when="0 */${a%h} * * *" ;;
      daily) when="$((10#${a#*:})) $((10#${a%%:*})) * * *" ;;
      weekly) when="$((10#${b#*:})) $((10#${b%%:*})) * * $(dow "$a")" ;;
    esac
    # cron runs lines with /bin/sh and a bare PATH: use this bash, and run.sh reads PATH from local/env.sh.
    printf '%s cd %q && %q ./run.sh %s %s:%s\n' "$when" "$ROOT" "$BASH" "$args" "$TAG" "$name" | sed 's/%/\\%/g; s/\\\\%/\\%/g'
  done <<< "$JOBS"
}
current() { crontab -l 2>/dev/null || true; }

case "$action" in
  install)
    lines="$(cron_lines)"
    if (( DRY )); then echo "Would add to your crontab:"; printf '%s\n' "$lines"; exit 0; fi
    mkdir -p "$ROOT/local"
    printf 'export PATH=%q\n' "$PATH" > "$ROOT/local/env.sh"   # cron's own PATH won't find claude, gh or python
    { current | grep -vF "$TAG" || true; printf '%s\n' "$lines"; } | crontab - || die "crontab refused the new lines"
    echo "installed $(printf '%s\n' "$lines" | wc -l | tr -d ' ') cron jobs (PATH saved to local/env.sh)"
    ;;
  remove)
    if (( DRY )); then echo "Would remove:"; current | grep -F "$TAG"; exit 0; fi
    { current | grep -vF "$TAG" || true; } | crontab - || die "crontab refused the change"
    echo "removed the oss-autopilot cron jobs for $ROOT"
    ;;
esac
if [[ "$action" == show || "$action" == install ]] && (( ! DRY )); then
  current | grep -F "$TAG" || echo "(no oss-autopilot cron jobs for $ROOT)"
fi
