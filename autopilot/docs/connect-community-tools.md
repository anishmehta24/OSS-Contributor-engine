# Connect Slack, Discord and LinkedIn to Claude Code

The community job (`5-community.sh`) keeps notes on the projects where you already have merged PRs. It records where each community talks, who the maintainers are, what they want help with, and what you could do next. Without any of the tools below it still works, from GitHub and public web pages. Each tool you connect lets it see more:

| Tool | What the job reads | What it never does |
|---|---|---|
| Slack | Public channels of workspaces you connected: announcements, roadmap talk, help wanted, mentions of you, the maintainers' own messages. Their Slack handles. | Send, react, join channels, read DMs or private channels |
| Discord | Channels of servers your bot was added to | Send, react, read DMs, manage anything |
| LinkedIn | Public profiles of the maintainers you work with: role, company, profile link | Send connection requests or messages, read your inbox |

The job runs Claude with `--permission-mode dontAsk` and a list of read-only tools (`helpers.py community-tools allow`), so the sending tools these servers offer are refused even if a prompt asked for them. Anything that should go out comes to you as a suggestion with a draft, in `data/community/latest.md`. You send it yourself, in your own words.

Scheduled jobs run Claude Code without a window. Add every server at **user scope** (`-s user`) so it loads whatever folder the job runs from, then check from that folder:

```bash
cd "$HOME"          # or your CLAUDE_CWD
claude mcp list     # each server you added should say "Connected"
```

## Slack

Slack runs an official MCP server, and Claude Code installs it as a plugin.

1. Install the plugin. Run `/plugin` in Claude Code, open Discover and install **slack** from claude-plugins-official, or from a terminal:
   ```bash
   claude plugin install slack@claude-plugins-official
   ```
2. Sign in. Run `/mcp` in Claude Code, pick `plugin:slack:slack`, choose **Authenticate**, and approve in the browser. Pick the workspace of the community you care about most.
3. Check. Ask Claude "which Slack channels can you see?" in a new session.

One connection reads one workspace. For each other community workspace, add another server that uses the same Slack app, then sign it in the same way and pick that workspace:

```bash
claude mcp add -s user --transport http --client-id 1601185624273.8899143856786 --callback-port 3118 \
  slack-galaxy https://mcp.slack.com/mcp
```

Then list the server names in `local/config.sh`, so the job may use their read tools:

```bash
COMMUNITY_SLACK_SERVERS="plugin_slack_slack slack-galaxy"
```

Notes:
- **Admin approval.** Some workspaces make an admin approve the Claude app before members can connect it. If the sign-in stops there, ask in the community, or skip that workspace. The job then marks Slack as "not connected" for it and uses public sources.
- **Join first.** Join the workspace and the channels you care about yourself, using the invite link the job puts in the brief. The job never joins anything.

## Discord

Discord has no official MCP server for reading community servers. The usual route is a **bot**, and a bot can read a server only after one of that server's admins invites it. That works for your own servers. It also works for communities whose admins agree to add a read-only bot. For most open source Discords you join as a member, it won't.

Don't use MCP servers that log in with your own Discord account (a "user token" or "self-bot"). That breaks Discord's terms, and accounts get banned for it.

If you can add a bot:

1. Create an application at <https://discord.com/developers/applications>. Under **Bot**, reset and copy the token, and turn on **Message Content Intent** and **Server Members Intent**.
2. Invite it with read-only permissions (View Channels + Read Message History = `66560`). An admin of the server opens this link:
   `https://discord.com/oauth2/authorize?client_id=<APPLICATION_ID>&scope=bot&permissions=66560`
3. Run [SaseQ/discord-mcp](https://github.com/SaseQ/discord-mcp) (MIT) in Docker. It keeps running and starts again after a reboot:
   ```bash
   docker run -d --name discord-mcp --restart unless-stopped -p 8085:8085 \
     -e SPRING_PROFILES_ACTIVE=http -e DISCORD_TOKEN=<bot token> saseq/discord-mcp:latest
   ```
4. Add it to Claude Code:
   ```bash
   claude mcp add -s user --transport http discord-mcp http://localhost:8085/mcp
   ```
   The name must match `COMMUNITY_DISCORD_SERVERS` (default `discord-mcp`). Docker has to be running when the job runs.

Without a bot, the job reads public mirrors where they exist: [Answer Overflow](https://www.answeroverflow.com) (Discord help channels made public), Discourse forums, GitHub Discussions and meeting notes. It also tells you which channels are worth reading yourself.

## LinkedIn

There is no official LinkedIn server for reading profiles. [stickerdaniel/linkedin-mcp-server](https://github.com/stickerdaniel/linkedin-mcp-server) (Apache-2.0) drives a real browser that is signed in as you. Before turning it on:

- **LinkedIn's terms.** LinkedIn's User Agreement does not allow automated access. The job keeps lookups rare: at most `COMMUNITY_LINKEDIN_LOOKUPS` (3) per community visit, only for people on the community's map who don't have a profile link yet, and never the same person twice. You still take the risk for your account.
- **People see the views.** Each lookup shows up in that person's "Who viewed your profile" as a visit from you. That is usually fine for maintainers you work with. Never turn it on for a GitHub account whose LinkedIn login isn't the one in the browser profile.
- **Off by default.** It is off until you add `linkedin` to the account's `COMMUNITY_SOURCES`.

Setup:

```bash
uvx mcp-server-linkedin@latest --login       # opens a browser; sign in once (the session is saved in ~/.linkedin-mcp)
claude mcp add -s user linkedin -e UV_HTTP_TIMEOUT=300 -- uvx mcp-server-linkedin@latest
```

Then, in `local/config.sh` (inside that account's `account_settings` case if you have several):

```bash
COMMUNITY_SOURCES="github web slack discord linkedin"
COMMUNITY_LINKEDIN_SERVER="linkedin"     # the name you used in claude mcp add
```

If the saved session expires, the job notes LinkedIn as "not connected", and you run `--login` again.

## Turn the job on and try it

```bash
./5-community.sh --list                          # your communities, their stage and last visit (no Claude)
./5-community.sh --account <login> <community>   # one visit now, e.g. galaxy-io or apache/beam
cat data/community/latest.md                     # today's brief
./schedule.sh install                            # schedules it daily at COMMUNITY_TIME (12:00)
```

Settings, in `local/config.sh`:

| Setting | Default | Meaning |
|---|---|---|
| `COMMUNITY_MIN_MERGED` | 3 | merged PRs before a project gets a community profile |
| `COMMUNITY_STAGES` | `3 6 10` | merged PRs that start the stages known contributor, regular and trusted |
| `COMMUNITY_REPOS` | empty | tracked below that bar (focus repos are always tracked) |
| `COMMUNITY_MAX_PER_RUN` | 3 | communities visited per run, one Claude call each |
| `COMMUNITY_REVISIT_DAYS` | 1 | days between visits to the same community |
| `COMMUNITY_SOURCES` | `github web slack discord` | add `linkedin` to opt in |
| `COMMUNITY_MODEL` | empty | a cheaper model for these runs, if you like |
| `COMMUNITY_EMAIL` | 1 | email the day's brief to `EMAIL_TO` |
| `COMMUNITY_TIME` | 12:00 | when it runs; empty turns it off |

What you get, per community:
- **Profile** (`data/<login>/community/<name>/profile.md`): channels, meetings, the contributor ladder and mentorship programmes, the people who matter and how they've dealt with you, what maintainers want now, and what you've done there.
- **Notes** (`.../notes/<date>.md`): what happened since the last visit.
- **Brief** (`data/community/latest.md`): 0-3 things to do today, each with why, where and a draft.

Asks for help that a maintainer posts in chat are saved as leads. The new-work job then starts from those.
