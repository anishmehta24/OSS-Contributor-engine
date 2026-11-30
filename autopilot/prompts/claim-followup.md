Task: follow up on an issue {{GH_USER}} asked to work on earlier.

Issue: {{ISSUE_URL}}
Claim comment: {{CLAIM_URL}} (posted {{CLAIM_DATE}})
Current assignees: {{ASSIGNEES}}
New PRs allowed in this call: {{MAX_PRS}}

Check your notes for the repo and issue number, then read the whole issue thread.

- Assigned to {{GH_USER}}, or a maintainer said go ahead, and MAX_PRS is 1: implement the fix and open a PR following the repo's CONTRIBUTING, AI policy and PR template (fork, clone or worktree into {{WORK_DIR}}, reproduce, failing test, fix, tests and linters, push, duplicate check again, `gh pr create --body-file`, remove the clone). Reference the issue with "Fixes #N".
- Same, but MAX_PRS is 0: do nothing now ("waiting"); a later run opens it.
- A maintainer asked a question: answer it briefly. Don't start coding yet.
- Assigned to someone else, a maintainer said no, or someone else opened a PR: do nothing ("lost").
- Nobody replied: do nothing. Don't bump.

Write exactly this JSON to {{OUT_FILE}}:
{"issue": "{{ISSUE_URL}}", "status": "pr_opened" | "replied" | "waiting" | "lost", "url": "PR or comment link, or empty", "note": "one short line", "needs_user": []}
Do not stop before this file is written.
