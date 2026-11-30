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

1. Check your notes for {{REPO}}: unfiled leads, things already tried, maintainers, build tricks, anything that says to stay away.
2. Read CONTRIBUTING, the AI policy, AGENTS.md, the PR template and the last ~20 merged PRs from outside contributors (title format, changelog fragments, test layout, sign-off). If the repo now bans agent PRs, or your notes say not to open new work here, stop and record a "skip".
3. Pick the work, best first:
   a. a lead from your notes or from earlier autopilot work above that still holds (re-check it isn't fixed, claimed or already in a PR);
   b. an open, unassigned, unclaimed bug with no linked PR and a clear expected behaviour;
   c. a real bug you find yourself: test a documented behaviour against the code (differential or property tests), wrappers whose unit tests stub out the real backend, edge cases (empty, None, unicode, boundaries) in code maintainers changed recently.
   Skip anything you can't reproduce, anything that needs design discussion you can't start, and anything trivial (typos, docs-only, lint).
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
