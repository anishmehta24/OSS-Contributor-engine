# Default settings for every script. Don't put your own values here: ./setup.sh writes them to
# local/config.sh, which is read at the end of this file, overrides anything below, and is never committed.

# GitHub accounts to work for, in this order. Empty = the account gh is signed in as.
# Each one uses its own token (GH_TOKEN=$(gh auth token -u <login>)), so the shared `gh auth` login is never switched.
ACCOUNTS=()

# Repos owned by these users or orgs are never touched. The account's own repos are always skipped.
EXCLUDE_OWNERS=""

# Fresh clones for autopilot work go here (deleted after push). Don't work in this folder by hand.
WORK_DIR="$HOME/oss-autopilot-work"

# Folder claude runs from. Empty = WORK_DIR. Set it to "$HOME" if you keep Claude memory for your home folder
# and want the agent to load it.
CLAUDE_CWD=""
# Optional folder of notes the agent greps before working in a repo (for example your Claude memory folder).
# Empty = no notes; the agent only knows what earlier autopilot runs did.
NOTES_DIR=""

MODEL=""                     # empty = Claude Code's default model
FALLBACK_MODEL=""            # used when MODEL is overloaded; empty = none
NOTIFY_MODEL="claude-haiku-5-5"
# Hard cap on spend per single claude call (USD). Empty = no cap.
MAX_BUDGET_PER_CALL="5"
# If claude exits before writing its result file, resume the same session this many times.
MAX_RESUMES=3
# How long to sleep when a usage/rate limit is hit before retrying (seconds).
RATE_LIMIT_SLEEP=1800

# The daily digest and urgent alerts are emailed here. Empty = no email; read data/status/latest.md instead.
# Sending needs an MCP server in Claude Code with a send-email tool; EMAIL_TOOL is that tool's name.
EMAIL_TO=""
EMAIL_TOOL="mcp__gmail__gmail_send_email"

# ---- new work (2-contribute.sh), per account ----
# Counted from GitHub over a rolling 24 h window, so PRs you open by hand count too.
MAX_NEW_PRS_PER_DAY=2
MAX_NEW_ISSUES_PER_DAY=2     # some repos want an issue before the PR
MAX_CLAIMS_PER_DAY=2
MAX_PRS_PER_RUN=1            # one PR per run, so a day's PRs come spread out
MAX_REPOS_PER_RUN=3          # repos looked at per run before giving up for this run
MAX_OPEN_PRS_PER_REPO=2      # never more open PRs than this in one repo
REPO_COOLDOWN_DAYS=3         # don't revisit a repo sooner than this, so a day's PRs are in different repos
CLAIM_EXPIRY_DAYS=10         # give up on a claim with no maintainer answer after this

# ---- comments (3-handle-reviews.sh) ----
REVIEW_INTERVAL_HOURS=4      # used by --loop
MAX_REVIEW_ITEMS_PER_PASS=12 # the rest wait for the next pass
MENTION_LOOKBACK_DAYS=7      # how far back to look at authored issues and @mentions

# ---- status + follow-ups (4-status.sh) ----
STALE_DAYS=10                # open PR with no human activity for this long gets a follow-up
PING_COOLDOWN_DAYS=10
MAX_PINGS_PER_RUN=3          # per account, at most one per repo

# ---- communities (5-community.sh) ----
# Once the account has COMMUNITY_MIN_MERGED merged PRs in a project, that project's community gets a profile
# (channels, maintainers, how they work), daily notes, and a short brief of what YOU could do next, with drafts.
# This job posts nothing anywhere: it reads, takes notes and suggests. See docs/connect-community-tools.md.
COMMUNITY_MIN_MERGED=3
COMMUNITY_STAGES="3 6 10"    # merged PRs that start the stages: known contributor, regular, trusted
COMMUNITY_REPOS=""           # tracked even below COMMUNITY_MIN_MERGED (FOCUS_REPOS are always tracked too)
# Repos of these owners each form their own community; any other owner is one community for all its repos.
COMMUNITY_SPLIT_OWNERS="microsoft google googleapis apache aws awslabs aws-powertools amazon NVIDIA NVIDIA-NeMo huggingface meta facebook facebookresearch pytorch ibm IBM databricks Azure salesforce intel"
COMMUNITY_MAX_PER_RUN=3      # communities visited per run (one Claude call each), per account
COMMUNITY_REVISIT_DAYS=1     # don't revisit a community sooner than this (focus repos first, then the oldest visit)
# Where it may read: github (always), web (project sites, forums, mailing lists, meeting notes),
# slack and discord (when those MCP servers are connected), linkedin (opt in: views show on people's profiles).
COMMUNITY_SOURCES="github web slack discord"
COMMUNITY_SLACK_SERVERS="plugin_slack_slack"   # Claude Code MCP server names, one per Slack workspace
COMMUNITY_DISCORD_SERVERS="discord-mcp"
COMMUNITY_LINKEDIN_SERVER="linkedin"
COMMUNITY_LINKEDIN_LOOKUPS=3 # LinkedIn profile lookups per Claude call, at most
COMMUNITY_MODEL=""           # empty = MODEL
COMMUNITY_EMAIL=1            # email the day's brief to EMAIL_TO (if set)

# ---- schedule (./schedule.sh install) ----
REVIEW_EVERY_HOURS=4                 # comments pass every N hours
REVIEW_TIMES=""                      # or at these daily times instead, e.g. "10:00 14:00 18:00 22:00"
CONTRIBUTE_TIMES="10:00 18:00"       # new work, daily at these times
STATUS_TIME="09:00"                  # daily digest and follow-ups
COMMUNITY_TIME="12:00"               # daily community notes and brief; empty = never
DISCOVER_AT="Sun 01:00"              # weekly search for new repos; empty = never
# More jobs, one per line: "name|HH:MM|job and arguments" (daily) or "name|Day HH:MM|job and arguments" (weekly),
# e.g. "contribute-extra|13:30|contribute --account octocat" or "discover-extra|Wed 01:00|discover --force"
EXTRA_JOBS=()

# ---- the account (one account) ----
# Commits are made as GIT_NAME <GIT_EMAIL>. Empty = your global git user.name / user.email.
GIT_NAME=""
GIT_EMAIL=""
LICENSES=""                  # only repos under these SPDX licenses, e.g. "Apache-2.0 MIT"; empty = any
EXTRA_REPOS=""               # always considered for new work, on top of repos where the account has merged PRs
FOCUS_REPOS=""               # visited first in every run, about once a day (still within the daily caps and repo-rules)
MAX_OPEN_PRS_PER_FOCUS_REPO=4  # open-PR limit in a focus repo, used there instead of MAX_OPEN_PRS_PER_REPO
FOCUS_COOLDOWN_DAYS=0.75     # revisit a focus repo after this many days (other repos: REPO_COOLDOWN_DAYS)
BOOST_CATEGORIES=""          # discovery categories whose "go" repos rank above the rest (below FOCUS_REPOS), e.g. "startups"
BOOST_SCORE=50               # how much they are raised
# What 1-discover.sh searches for, one "name|description" per category; an optional third field,
# "name|description|target", sets how many candidates one run looks for (default 15-25).
DISCOVERY_CATEGORIES=(
  "fit|Active, welcoming projects that match this account's skills: the languages and frameworks in its own repos and merged PRs, and the interests in its account rules"
)

# With several accounts, define account_settings in local/config.sh with one case per login that sets
# GIT_NAME, GIT_EMAIL, LICENSES, EXTRA_REPOS, FOCUS_REPOS, COMMUNITY_SOURCES, DISCOVERY_CATEGORIES and any cap
# that differs (see README).
account_settings() { return 0; }

[[ -f "$ROOT/local/config.sh" ]] && source "$ROOT/local/config.sh"
