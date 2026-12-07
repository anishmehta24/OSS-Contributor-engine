Task: find organizations and repositories worth contributing to for {{GH_USER}}, in this category:

  {{CATEGORY_DESC}}

This account's own rules (the "Account rules" section of your instructions) decide what fits: license, domain, interests, owners to avoid. Apply them to every candidate. If they limit the account to one domain, a general-purpose repo with no open work in that domain is a "skip".

Look for organizations as well as single repos: an org with several active repos that merge outside PRs is worth more than one repo. List its best repos individually.

Use `gh` (it is authenticated as {{GH_USER}}) and web search. Aim for {{TARGET}}. Skip:
- repos listed here (already contributed to, or already judged):
{{KNOWN_REPOS}}
- repos matching these patterns, where our rules say no new work:
{{NO_NEW_WORK}}
- anything your notes say to stay away from: check your notes for the repo and org name before giving a verdict.

For each candidate, check with real data, not reputation:
- Activity: commits and merged PRs in the last 30 days.
- Outside contributor friendliness: of PRs from non-members merged or closed in the last 90 days, how many were merged; how long until the first maintainer review (rough median). `gh pr list -R owner/repo --state merged --limit 100 --json author,authorAssociation,createdAt,mergedAt` and similar.
- Open, unassigned bugs with no linked PR, weighted toward important ones: priority or severity labels (high, P0/P1, critical, regression, security, data loss, crash), maintainer-confirmed, or many reactions. A repo whose open bugs are all cosmetic or "good first issue" scores lower (if the account rules limit the domain, only issues in that domain).
- Whether issues must be assigned before a PR ("comment to get assigned", `/assign`, `take` bots).
- AI policy: search CONTRIBUTING.md, AI_POLICY.md, AGENTS.md, .github/, docs for "AI", "LLM", "Copilot", "agent", "generated". Classify as "banned", "disclosure_required", or "none_found".
- License (`gh api repos/OWNER/REPO --jq .license.spdx_id`, and the LICENSE file if that says NOASSERTION).
- CLA or DCO requirement.
- Language and how heavy the local build/test setup is (the machine is {{MACHINE}}; skip repos that need a GPU or huge builds to run tests).

Verdict per repo: "go" (fits the account's rules, active, merges outside PRs, reasonable setup, AI not banned), "maybe", or "skip" (with reason).

Write the result as a JSON array to exactly this file: {{OUT_FILE}}

Each element:
{
  "repo": "owner/name",
  "category": "{{CATEGORY}}",
  "verdict": "go" | "maybe" | "skip",
  "score": 0-100,
  "language": "...",
  "license": "SPDX id",
  "outside_merge_rate_90d": 0.0-1.0 or null,
  "median_first_review_days": number or null,
  "open_candidate_issues": number,
  "assignment_required": true | false,
  "ai_policy": "banned" | "disclosure_required" | "none_found",
  "ai_policy_note": "short quote or path, or empty",
  "cla": "cla" | "dco" | "none",
  "setup_weight": "light" | "medium" | "heavy",
  "notes": "one or two short sentences (if the account rules limit the domain: what work in that domain is there)"
}

Keep going until every candidate has been checked and the file is written. Do not post anything on GitHub during discovery.
