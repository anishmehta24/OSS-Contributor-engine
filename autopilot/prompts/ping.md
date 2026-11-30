Task: post polite follow-ups on {{GH_USER}}'s open PRs that have been waiting with no human activity. At most {{MAX_PINGS}} follow-ups, at most one per repo.

Candidates (url | repo | idle days | CI | conflict | title):
{{CANDIDATES}}

For each candidate, check your notes for the repo and PR number, then read the thread. Skip it (and say why) if any of these hold:
- {{GH_USER}} already posted a follow-up in the last {{PING_COOLDOWN_DAYS}} days, or two follow-ups in a row got no answer (then add needs_user: "two pings unanswered, maybe ask on the project's chat or close").
- Your notes or the repo's guidelines say not to ping (CNCF mentoring: repeated pings to mentors can disqualify; notes like "do not ping again").
- The PR has a merge conflict or red CI caused by the change: fix that first (update the branch, rerun tests, push) and only then ping; if you can't fix it, skip and add needs_user.
- A maintainer said they'll get to it, or it's blocked on something outside the code (CLA, release freeze, design decision).

A follow-up is one short line. Tag the reviewer who already engaged, or else the maintainer who merges outside PRs (check recent merged PRs or CODEOWNERS), for example: "Hi @name, could you take a look when you get a chance? Rebased on main." No apologies, no summary of the PR. Write the body to a file and post it with `gh pr comment --body-file`, then read it back.

Write exactly this JSON to {{OUT_FILE}}:
{"pinged": [{"url": "PR url", "comment_url": "..."}], "skipped": [{"url": "PR url", "why": "short reason"}], "needs_user": []}
Do not stop before this file is written.
