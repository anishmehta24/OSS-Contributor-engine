Task: find one good contribution in {{REPO}} for {{GH_USER}} and, if it is solid, open it.

Limits for this call: at most {{MAX_PRS}} new PR, at most {{MAX_ISSUES}} new issue, at most {{MAX_CLAIMS}} claim comment. Opening nothing is a fine outcome; a weak PR is not.

What we know:
- Merged PRs from {{GH_USER}} here: {{MERGED_60D}} in the last 60 days, {{MERGED_ALL}} in total. License: {{LICENSE}}.
- Rule notes for this repo: {{RULE_NOTE}}
- Open PRs from {{GH_USER}} here:
{{MY_OPEN_PRS}}
- Earlier autopilot work here (don't redo these):
{{PAST_WORK}}
- Discovery notes:
{{REPO_INFO}}

Steps:

1. Check your notes for {{REPO}}: unfiled leads, things already tried, maintainers, build tricks, anything that says to stay away. Also read the community profile, if there is one: {{COMMUNITY_PROFILE}}. Its "What maintainers want now" section is where to look first for weighted work.
2. Read CONTRIBUTING, the AI policy, AGENTS.md, the PR template and the last ~20 merged PRs from outside contributors (title format, changelog fragments, test layout, sign-off). If the repo now bans agent PRs, or your notes say not to open new work here, stop and record a "skip".
3. Pick the work. The goal is one important bug, not a quick fix: a few weighty PRs beat many small ones. Best first:
   a. a high-priority open bug: labelled with the repo's priority or severity labels (priority/high, P0, P1, critical, blocker, regression, security, data loss, crash; see `gh label list -R {{REPO}}`), confirmed or triaged by a maintainer, or hit by several users (reactions, duplicates, "same here" comments). Start from `gh issue list -R {{REPO}} --state open --label bug --search "no:assignee sort:reactions-+1-desc"` and the open issues under those labels or the current milestone;
   b. a lead from your notes or from earlier autopilot work above that meets the same bar and still holds (re-check it isn't fixed, claimed or already in a PR);
   c. a real bug you find yourself that users would actually hit: wrong results or silent data corruption, crashes or hangs on ordinary input, security or privacy leaks, concurrency bugs, resource leaks, a documented feature that doesn't work. Look in the core code paths and in code maintainers changed recently, and test documented behaviour against the code.
   Not worth a run: typos, docs-only, lint, cosmetic output, test-only changes, dependency bumps, and one-line guards for edge cases nobody hits. Skip anything you can't reproduce or that needs design discussion you can't start. If nothing in this repo meets the bar, record a "skip" that says so; don't fall back to a small fix.
3b. Before writing any fix, make sure the bug is identified correctly:
   - reproduce it on the current default branch with a minimal script or a failing test, and keep the output;
   - find the root cause and fix that, not the symptom; check whether the same cause breaks other callers;
   - check it isn't already fixed on the default branch or in an open PR, isn't assigned or claimed, and that maintainers treat it as a bug (not "works as intended" or "needs design");
   - write its impact in one or two sentences: who hits it, what goes wrong, how bad. If you can't, it isn't important enough.
   Spending the whole call on one fix is fine. Put the reproduction and the impact in the PR body, briefly, in the repo's PR format, and start each pr, issue_opened, claim and lead note with "Impact: ...".
4. If the repo requires assignment first: post one short claim comment (counts against the claim limit) and stop on that issue; a later run picks it up once assigned.
   If it requires an issue first: open the issue (counts against the issue limit). Open the PR in this same call only if the guidelines allow a PR without waiting for triage, and never after writing "I can open a PR".
5. Otherwise implement: `gh repo fork --clone=false` if needed, clone or worktree into {{WORK_DIR}}, branch, failing test on the default branch, fix, run the repo's own tests and linters, commit, push to the fork, repeat the duplicate check, write the body to a file, `gh pr create --body-file`, read the PR back. Remove the clone.
6. If you found something real but didn't file it (limits, needs scope answer, waiting on triage), record it as a "lead" action so the next run can use it.

When done, write exactly this JSON to {{OUT_FILE}}:
{
  "repo": "{{REPO}}",
  "actions": [
    {"type": "pr" | "issue_opened" | "claim" | "lead" | "skip", "issue": "https://github.com/... or empty", "url": "link to PR/issue/comment or empty", "title": "...", "note": "one short line"}
  ],
  "needs_user": [ {"url": "...", "what": "e.g. sign the CLA at <link>", "urgent": false} ]
}
Do not stop before this file is written.
