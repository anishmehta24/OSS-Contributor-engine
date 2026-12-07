# oss-autopilot

Scheduled open source work for your GitHub account, driven by [Claude Code](https://claude.com/claude-code) running headless on your own machine. Part of [OSS Contributor Engine](../README.md): the engine finds and investigates issues that fit you, the autopilot does the daily work on your machine.

It runs the daily open source loop on a timer: answer review comments, fix conflicts and red CI, find a good issue and open a tested PR, follow up on PRs nobody has looked at, and send you a short digest. Once you have a few merged PRs in a project, it also keeps notes on that project's community and tells you how to get more involved there. Hard caps keep the output from turning into a burst of PRs that maintainers read as spam.

It runs on Windows (Git Bash), macOS and Linux, for one account or several. Each account keeps its own token, git identity and rules.

## Quick start

You need git, Python 3.8+, bash 4.4+ (macOS: `brew install bash`), the [GitHub CLI](https://cli.github.com) signed in with `gh auth login`, and Claude Code, installed and signed in once.

```bash
git clone --depth 1 https://github.com/anishmehta24/OSS-Contributor-engine.git
cd OSS-Contributor-engine/autopilot
./setup.sh
```

`setup.sh` checks those tools and asks a few questions: your GitHub account, the name and email for commits, how many PRs a day, what you'd like to work on, and any repos you want to include. It then does four things:
- Writes your answers to `local/`.
- Marks your older PR comments as handled, so the first pass doesn't reply to years of history.
- Schedules the jobs.
- Optionally runs a first search for repos that fit you.

It can also run without questions. The engine's **Connect Claude Code** page (`/claude-code`) generates this command, with your interests and repos filled in from your profile and matches:

```bash
./setup.sh --yes --login octocat --prs-per-day 1 --interests "Python CLIs, testing" --repos "owner/repo owner/other"
```

From then on the jobs **push code and post comments as your account by themselves**, within the caps. Pause any time with `touch data/PAUSE`.

## What runs, and when

| Job | Script | When (default) | What it does |
|---|---|---|---|
| comments | `3-handle-reviews.sh` | every 4 h | Open PRs with new human comments, bot reviews, merge conflicts or red CI. Also new comments on issues the account opened, and @mentions. One Claude call per item. |
| new work | `2-contribute.sh` | 10:00 and 18:00 | Claim follow-ups first, then repos ranked by recent merges, `EXTRA_REPOS` and discovered repos. **At most 2 new PRs per rolling 24 h** (counted on GitHub, so PRs opened by hand count too), 1 per run, and a repo isn't visited again for 3 days, so a day's PRs land in different repos. Repos in `FOCUS_REPOS` go first and may be revisited after `FOCUS_COOLDOWN_DAYS` (0.75), with their own open-PR limit `MAX_OPEN_PRS_PER_FOCUS_REPO` (4); they still count against the daily caps. Discovered `go` repos in `BOOST_CATEGORIES` rank next, above the other repos. |
| status | `4-status.sh` | 09:00 | The last 24 h only: PRs merged, opened and closed, who commented on your PRs, issues and @mentions and what they said, follow-ups it sent on PRs idle 10+ days (max 3), and new needs-you items. Written to `data/status/latest.md`, and emailed if `EMAIL_TO` is set. |
| community | `5-community.sh` | 12:00 | For each project where the account has `COMMUNITY_MIN_MERGED` (3) merged PRs: where the community talks and meets, who the maintainers are and what they want help with, what happened since the last visit (GitHub, the web, and Slack, Discord or LinkedIn if connected), and 0-3 things for you to do next with drafts. Posts nothing. See [Communities](#communities). |
| discovery | `1-discover.sh` | Sundays 01:00 | Searches for orgs and repos that fit the account (its languages, its interests, `DISCOVERY_CATEGORIES`), checks activity, outside merge rate, AI policy and license, and saves verdicts to `data/<account>/repos.json`. New work considers every "go" repo. |

Every time and cap is a setting in `config.sh`. Copy the ones you want to change into `local/config.sh`, then run `./schedule.sh install` again if you changed a time.

```mermaid
flowchart LR
    TS["Task Scheduler (Windows) / cron (macOS, Linux)"] --> RUN[run.sh]
    RUN --> J[job script]
    J -->|picks work, checks caps + repo rules| H[helpers.py]
    J -->|one call per item| C["claude -p (headless)"]
    C -->|gh / git as that account| GH[(GitHub)]
    C -->|stream-json| L[data/logs/activity.log]
    C -.->|community job: read only| CH[(Slack / Discord / LinkedIn)]
    J --> D[data/: actions, needs-you, status, community]
    D -->|09:00 digest| M[latest.md / email]
```

## Your settings: `local/`

Everything about you lives in `local/`, which git ignores, so updating the code never touches it:

| File | What's in it |
|---|---|
| `local/config.sh` | Your values for anything in `config.sh`: account, commit identity, caps, schedule, models, budget, email. Read last, so it wins. |
| `local/account-<login>.md` | The account's own rules, added to every Claude call: interests, licenses, domains, what never to touch. Without it, `prompts/account-default.md` is used. |
| `local/repo-rules.txt` | Your own per-repo rules, same columns as `repo-rules.txt` (see Safety rails). |
| `local/voice.md` | Optional extra lines for the agent's instructions on this machine. |
| `local/env.sh` | macOS/Linux: the PATH cron jobs use, saved by `./schedule.sh install`. |

Optional settings worth knowing:
- `NOTES_DIR`: a folder of notes the agent greps before working in a repo, for example your Claude memory folder. Notes about a repo (maintainers, earlier attempts, "stay away") then guide its work.
- `CLAUDE_CWD`: the folder Claude runs from. Set it to `"$HOME"` to load memory saved for your home folder.
- `MODEL`, `FALLBACK_MODEL`, `MAX_BUDGET_PER_CALL`: which model, and the USD cap per Claude call (default 5).
- `EMAIL_TO`, `EMAIL_TOOL`: email the digest through an email-sending MCP tool you have in Claude Code.

### Several accounts

Set `ACCOUNTS=(login1 login2)` in `local/config.sh` and define `account_settings` with one case per login. Each case sets that account's identity and anything that differs:

```bash
account_settings() {
  case "$1" in
    login1) GIT_NAME="..."; GIT_EMAIL="..."; MAX_NEW_PRS_PER_DAY=4 ;;
    login2) GIT_NAME="..."; GIT_EMAIL="..."; LICENSES="Apache-2.0 MIT"
            DISCOVERY_CATEGORIES=("privacy|Apache-2.0 or MIT privacy projects") ;;
  esac
}
```

Each job sets `GH_TOKEN=$(gh auth token -u <login>)`, so `gh` and `git push` act as that account, and the shared `gh auth` login is never switched. Commits get the identity through `GIT_AUTHOR_*` / `GIT_COMMITTER_*`. To run extra jobs for one account only, use `EXTRA_JOBS`, for example `"contribute-extra|13:30|contribute --account login1"`.

## Communities

Merged PRs get you known in a project. What gets you further (bigger issues, a reviewer role, a mentorship slot, sometimes a job) happens in its chat, calls and roadmap discussions. The community job helps with that part. It doesn't do it for you.

- **When.** A project becomes a community once the account has `COMMUNITY_MIN_MERGED` (3) merged PRs there; `COMMUNITY_REPOS` and `FOCUS_REPOS` are tracked from the start. One owner is one community (all of `philterd/*`), except big companies in `COMMUNITY_SPLIT_OWNERS`, where each repo stands alone (`apache/beam`).
- **Stages**, from `COMMUNITY_STAGES` (`3 6 10`):
  - known contributor: join the chat, introduce yourself, thank a reviewer, go to a community call;
  - regular: ask for a bigger roadmap item, propose designs, review and reproduce other people's work;
  - trusted: the contributor ladder, mentoring, talks, and asking about roles when a company is behind the project.
- **What it keeps**, per community, in `data/<login>/community/<name>/`:
  - `profile.md`: channels, meetings, the contributor ladder and programmes (GSoC, LFX), the 5-12 people who matter and how they've dealt with you, what maintainers want now, and what you've done there;
  - `notes/<date>.md`: what happened since the last visit.
- **What you get**: `data/community/latest.md`, the day's brief. Per community, 0-3 suggestions, each with why, where and a draft, emailed if `EMAIL_TO` is set (`COMMUNITY_EMAIL`).
- **Leads.** A bug or roadmap item a maintainer asks for help with becomes a lead, and the new-work job looks there first. New-work runs also read the profile's "What maintainers want now".
- **Posts nothing.** These runs get `--permission-mode dontAsk` and only the read tools of Slack, Discord and LinkedIn, so no message, reaction, join or connection request can go out. It reads public channels only, never DMs.
- **More sources.** Connect Slack, Discord and LinkedIn to Claude Code with **[docs/connect-community-tools.md](docs/connect-community-tools.md)**. LinkedIn is opt-in per account (`COMMUNITY_SOURCES`), because every profile lookup shows on that person's profile as a visit from you.

```bash
./5-community.sh --list                       # communities, stage, last visit
./5-community.sh --account <login> galaxy-io  # visit one now
```

## Watching it live

Everything the automation does goes to one readable log, as it happens: job start and end, which repo it picked, every command Claude runs, every file it reads or edits, what it says, errors, and how each call ended (time, turns, cost).

```bash
./watch.sh            # follow data/logs/activity.log
```
On Windows you can also double-click **`watch.cmd`** for a PowerShell window that follows the same file.

Sample:
```
[2026-11-24 20:00:02] === 3-handle-reviews start
[2026-11-24 20:00:31] reviews[octocat]: 1 item(s) need attention
[2026-11-24 20:00:38] [octocat review-octo-org/widgets#238] claude started (model claude-opus-5-5, session 7bd4...)
[2026-11-24 20:00:44] [octocat review-octo-org/widgets#238] $ gh pr view 238 --repo octo-org/widgets --comments
[2026-11-24 20:00:59] [octocat review-octo-org/widgets#238] says: The reviewer wants the default kept and a test for the new path.
[2026-11-24 20:02:40] [octocat review-octo-org/widgets#238] edit /home/octocat/oss-autopilot-work/widgets/src/widgets/labels.py
[2026-11-24 20:03:52] [octocat review-octo-org/widgets#238] $ python -m pytest tests/test_labels.py -q
[2026-11-24 20:04:11] [octocat review-octo-org/widgets#238] GITHUB> git push origin fix-labels && gh pr comment 238 --body-file reply.md
[2026-11-24 20:04:15] [octocat review-octo-org/widgets#238]   -> https://github.com/octo-org/widgets/pull/238#issuecomment-...
[2026-11-24 20:04:20] [octocat review-octo-org/widgets#238] finished: success, 3m42s, 21 turns, $1.10
[2026-11-24 20:04:21] === 3-handle-reviews end (exit 0)
```

How to read it:
- `$ ...` is a shell command. `GITHUB> ...` is a command that changes something on GitHub (push, comment, PR, review, API write), followed by `->` with what GitHub returned.
- `! error:` is a failed tool call. `| ...` is a step inside a subagent.
- `claude exit N: ...` shows the real error when the Claude CLI itself fails (for example `command not found`).

`activity.log` rolls over to `activity.log.1` at 20 MB. The full raw stream of each call (every tool result included) is in `data/logs/<time>-<account>-<label>.<try>.jsonl`, deleted after 30 days.

## Safety rails

- **Caps** are counted on GitHub over a rolling 24 h window, not from local state, so a manual PR uses the same budget.
- **Repo rules** are enforced by the scripts, not left to the model. `repo-rules.txt` lists projects whose AI policy rules out autonomous work; add your own to `local/repo-rules.txt`. When several lines match, the strictest value wins:
  - `draft` never posts. Proposed replies go to `data/needs-you.md` (repos whose AI policy wants the human's own words).
  - `new no` means no new issues, PRs or claims.
  - `ping no` means no follow-ups.
- **Freeze on criticism.** A comment that asks "are you a bot" or criticises AI use freezes the repo (`data/frozen.txt`) and emails right away. Delete the line to unfreeze.
- **`prompts/voice.md`** goes into every call: plain human writing, no AI trailers, disclosure only where a repo requires it, duplicate checks before opening anything, and shell traps to avoid when posting.
- **`claude-settings.json`** turns off Claude's own commit and PR attribution.
- **Budget**: `MAX_BUDGET_PER_CALL` (USD) caps each Claude call. Usage limits are waited out, not retried in a loop.
- **One job at a time**: all jobs share a lock, and only one copy of each job (same script and arguments) waits or runs, so tasks missed while the computer was off don't run back to back. A lock whose job was killed is taken over at once; one older than 12 h is treated as dead.

## Where to look

| File | What's in it |
|---|---|
| `data/logs/activity.log` | Everything, live (see above). |
| `data/needs-you.md` | Things only you can do: suggestion clicks, CLAs, draft replies for draft-mode repos, urgent items. |
| `data/status/latest.md` | The latest daily digest. |
| `data/<account>/actions.jsonl`, `reviews.jsonl` | One line per thing the jobs did (PRs, claims, replies, pings). |
| `data/<account>/repos.json` | Discovered repos and their verdicts. Flip a verdict to change what new work considers. |
| `data/community/latest.md` | Today's community brief: what to do next in each project, with drafts. |
| `data/<account>/community/<name>/` | Each community's profile and daily notes. |
| `data/logs/run.log`, `cron.log` | Script-level log and job start/exit codes. |

`data/` is local state and is not committed.

## Controls

```bash
touch data/PAUSE                     # pause every job      (rm to resume)
touch data/PAUSE-<login>             # pause one account
./3-handle-reviews.sh --list         # what the comment job would handle now
./2-contribute.sh --list             # caps left + repo order
./4-status.sh --no-ping --no-email   # digest without posting or emailing
./3-handle-reviews.sh --baseline 2   # skip the current backlog except human comments from the last 2 days
./run.sh discover                    # search for repos now
./5-community.sh --list              # communities, their stage and last visit
./schedule.sh show                   # what is scheduled (also: install, remove, install --dry-run)
```

Scheduling:
- **Windows:** jobs go into Task Scheduler under `\oss-autopilot\` and run hidden through `hidden.vbs` → `run.sh`, only while you are logged in. A run missed during sleep starts on wake.
- **macOS and Linux:** jobs are crontab lines tagged `# oss-autopilot[<folder>]`. A run missed during sleep is skipped.

## Layout

```
setup.sh        first-time setup: checks tools, writes local/, schedules
1-discover.sh  2-contribute.sh  3-handle-reviews.sh  4-status.sh  5-community.sh   the jobs
lib.sh          shared shell helpers: accounts, locks, run_claude (streams into activity.log), email
helpers.py      GitHub queries, caps, queues, state, the activity-log formatter
config.sh       every setting, with defaults (your values go in local/config.sh)
repo-rules.txt  per-repo rules the scripts enforce
prompts/        prompt templates per job, plus voice, notes and the default account rules
docs/           connect-community-tools.md: Slack, Discord and LinkedIn for the community job
schedule.sh     installs the jobs: Task Scheduler on Windows (schedule.ps1, hidden.vbs), crontab elsewhere
run.sh          entry point the scheduler calls
watch.sh, watch.cmd                follow the activity log
```

## Troubleshooting

- **`claude exit 127: ... command not found`** in the activity log: the Claude CLI wasn't found when the job ran, often mid self-update. Check `command -v claude` in a new terminal. On macOS/Linux, run `./schedule.sh install` again so cron gets your current PATH.
- **`token for X resolves to ''`**: `gh` couldn't reach GitHub or the account's login expired. Run `gh auth status`.
- **`is already running`** / **`waiting for the work lock`**: another job holds the lock. A lock left by a run that was killed is taken over at once (`took over the ... lock`); an old-style lock with no `pid` file clears after 12 h, or remove `data/.lock-*`.
- **`the same job is already waiting or running`**: a second copy of a job started while the first was still waiting or running (normal after the computer was off), so it stopped.
- **`nothing to work on yet`**: the account has no merged PRs, `EXTRA_REPOS` or discovered repos. Run `./run.sh discover` or add repos to `EXTRA_REPOS`.
- **`slack not connected`** (or discord, linkedin) in the community brief: that server isn't connected for Claude Code, or isn't signed in to this community's workspace. See [docs/connect-community-tools.md](docs/connect-community-tools.md).
- **Pushes fail with an authentication error**: git can't log in to GitHub over https. Run `gh auth setup-git`.
