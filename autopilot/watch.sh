#!/usr/bin/env bash
# watch.sh [lines]: follow everything the autopilot does, live (Ctrl+C to stop).
f="$(cd "$(dirname "$0")" && pwd)/data/logs/activity.log"
touch "$f"
tail -n "${1:-60}" -F "$f"
