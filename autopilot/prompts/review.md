Task: handle new activity on the {{KIND}} {{URL}} ("{{TITLE}}") for {{GH_USER}}.

Mode: {{MODE}}
{{MODE_TEXT}}

Rule notes for this repo: {{RULE_NOTE}}

Why it was picked up:
{{REASONS}}

New activity since {{GH_USER}}'s last commit or comment (bots included for context):
{{NEW_ACTIVITY}}

Steps:

1. Check your notes for {{REPO}} and #{{NUMBER}}. Read the whole thread: `gh pr view {{NUMBER}} -R {{REPO}} --comments` plus `gh api repos/{{REPO}}/pulls/{{NUMBER}}/comments` and the diff for PRs, `gh issue view {{NUMBER}} -R {{REPO}} --comments` for issues.
2. For each human point aimed at {{GH_USER}} or their PR/issue:
   - A code change you agree with: make it in a clone or worktree of the fork branch under {{WORK_DIR}}, run the tests and linters, commit in the repo's style, push. Reply in that thread with what changed and the short sha.
   - A judgement call you disagree with: one or two sentences of reasoning, offer to change it if they prefer.
   - A question: answer only what was asked.
   - A ```suggestion``` block: rule 10.
   - Thanks, approval, "/ok to test", or anything only waiting on them: do nothing.
   - Bot/human question, criticism, tense tone: rule 11.
3. Bot review comments (CodeRabbit, Copilot, Codex, Baz, Gemini, Sonar...): act only if a maintainer pointed at one or it describes a real bug you confirm. If you fix one, "Fixed in abc1234." on that thread is enough. Never argue with a bot.
4. Merge conflict, or a maintainer asked to update the branch: merge (or rebase, if the repo prefers) the default branch, fix conflicts, rerun tests, push. Don't comment just to say so.
5. Failing CI: read the logs. Fix it if the change caused it. If it is unrelated or flaky, say so in one line only if a maintainer seems to be waiting.
6. A mention on someone else's thread: reply only if someone asked {{GH_USER}} something directly. Otherwise do nothing.
7. If what the PR does changed, update the PR description (write it to a file, `gh pr edit --body-file`).
8. Remove the clone when done.

Write exactly this JSON to {{OUT_FILE}}:
{"url": "{{URL}}", "done": ["one short line per thing you did, or 'nothing needed: <why>'"],
 "needs_user": [{"url": "...", "what": "...", "draft": "reply text you propose, if any", "urgent": false, "freeze_repo": false}]}
Do not stop before this file is written.
