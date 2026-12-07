/**
 * Builds the commands that set up oss-autopilot (the `autopilot/` folder of
 * this repo) on someone's own machine, from the options on /claude-code.
 *
 * Pure functions, no React: the page renders them, and they are easy to check
 * by hand. Everything here ends up in a shell, so every value is validated
 * and single-quoted for bash.
 */

import { REPO_URL } from "@/lib/site";

export const AUTOPILOT_DOCS = `${REPO_URL}/tree/main/autopilot#readme`;
export const COMMUNITY_GUIDE = `${REPO_URL}/blob/main/autopilot/docs/connect-community-tools.md`;

export type Os = "windows" | "macos" | "linux";

export type AutopilotOptions = {
  login: string;
  prsPerDay: number;
  interests: string;
  repos: string[];
  licenses: string;
};

const LOGIN_RE = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/;
const REPO_RE = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
const LICENSE_RE = /^[A-Za-z0-9.+-]+$/;

export const isLogin = (s: string) => LOGIN_RE.test(s);

/**
 * Splits free text into owner/name repos. Accepts github.com URLs too, so a
 * pasted link works. Returns the valid repos and the tokens that weren't.
 */
export function parseRepos(text: string): { repos: string[]; invalid: string[] } {
  const repos: string[] = [];
  const invalid: string[] = [];
  for (const raw of text.split(/[\s,]+/).filter(Boolean)) {
    const token = raw
      .replace(/^https?:\/\/(www\.)?github\.com\//i, "")
      .replace(/\.git$/i, "")
      .replace(/\/+$/, "")
      .split("/")
      .slice(0, 2)
      .join("/");
    if (REPO_RE.test(token)) {
      if (!repos.includes(token)) repos.push(token);
    } else {
      invalid.push(raw);
    }
  }
  return { repos, invalid };
}

export function parseLicenses(text: string): { licenses: string[]; invalid: string[] } {
  const tokens = text.split(/[\s,]+/).filter(Boolean);
  return {
    licenses: tokens.filter((t) => LICENSE_RE.test(t)),
    invalid: tokens.filter((t) => !LICENSE_RE.test(t)),
  };
}

/** Quotes a value for bash. Plain words stay bare so the command reads well. */
export function shq(value: string): string {
  if (/^[A-Za-z0-9_.,:/@+=-]+$/.test(value)) return value;
  return `'${value.replace(/'/g, `'\\''`)}'`;
}

/** The arguments for ./setup.sh (without the leading ./setup.sh). */
export function setupArgs(o: AutopilotOptions, extra: string[] = []): string {
  const args: string[] = [...extra];
  if (o.login && isLogin(o.login)) args.push("--login", o.login);
  args.push("--prs-per-day", String(o.prsPerDay));
  const interests = o.interests.replace(/\s+/g, " ").trim();
  if (interests) args.push("--interests", shq(interests));
  if (o.repos.length) args.push("--repos", shq(o.repos.join(" ")));
  const { licenses } = parseLicenses(o.licenses);
  if (licenses.length) args.push("--licenses", shq(licenses.join(" ")));
  return args.join(" ");
}

/** Commands to paste into a terminal (Git Bash on Windows). setup.sh asks the rest. */
export function terminalCommands(o: AutopilotOptions): string {
  return [
    `git clone --depth 1 ${REPO_URL}.git`,
    "cd OSS-Contributor-engine/autopilot",
    `./setup.sh ${setupArgs(o)}`,
  ].join("\n");
}

/**
 * A prompt to paste into Claude Code, which then does the setup itself: it
 * clones, runs setup.sh without questions, installs what's missing, and asks
 * the person only for what needs them (gh auth login, a commit identity).
 * Discovery takes 5-15 minutes, longer than a tool call should block, so it
 * runs in the background after setup.
 */
export function claudeCodePrompt(o: AutopilotOptions, os: Os): string {
  const who = o.login && isLogin(o.login)
    ? `my GitHub account ${o.login}`
    : "the GitHub account gh is signed in as";
  const discoverAccount = o.login && isLogin(o.login) ? ` --account ${o.login}` : "";
  const lines = [
    `Set up oss-autopilot on this machine for ${who}. It is the autopilot folder of ${REPO_URL}. Read autopilot/README.md first so you know what the jobs do.`,
    "",
    `1. If ~/OSS-Contributor-engine isn't there yet: git clone --depth 1 ${REPO_URL}.git ~/OSS-Contributor-engine`,
    `2. In ~/OSS-Contributor-engine/autopilot run: ./setup.sh ${setupArgs(o, ["--yes", "--no-discover"])}`,
    "3. If setup.sh reports a missing tool, install it and run step 2 again. If it needs me (gh auth login, or a name and email for commits), stop and tell me exactly what to run or answer.",
    `4. When it finishes, start ./1-discover.sh${discoverAccount} in the background (it takes 5 to 15 minutes), then show me ./schedule.sh show and ./2-contribute.sh --list.`,
    "5. Ask me whether I want to connect Slack, Discord or LinkedIn for the community job. If I do, follow autopilot/docs/connect-community-tools.md with me; the sign-ins are mine to do.",
  ];
  if (os === "windows") lines.push("", "This is Windows: run these in Git Bash.");
  if (os === "macos") lines.push("", "This is macOS: the scripts need bash 4.4+ from Homebrew (brew install bash).");
  return lines.join("\n");
}

/** What to install first, per OS. */
export const PREREQS: Record<Os, { note: string; commands: string }> = {
  windows: {
    note: "In PowerShell, then open Git Bash for the rest. Git for Windows includes Git Bash.",
    commands: [
      "winget install --id Git.Git -e",
      "winget install --id GitHub.cli -e",
      "winget install --id Python.Python.3.12 -e",
      "irm https://claude.ai/install.ps1 | iex",
    ].join("\n"),
  },
  macos: {
    note: "With Homebrew. macOS ships bash 3.2; the scripts need 4.4 or newer.",
    commands: [
      "brew install git gh python bash",
      "curl -fsSL https://claude.ai/install.sh | bash",
    ].join("\n"),
  },
  linux: {
    note: "Debian or Ubuntu shown; use your distro's package manager otherwise. For gh, see cli.github.com.",
    commands: [
      "sudo apt install git python3 cron gh",
      "curl -fsSL https://claude.ai/install.sh | bash",
    ].join("\n"),
  },
};

/** Sign-ins, the same on every OS. */
export const SIGN_IN = ["gh auth login", "claude   # sign in once, then /exit"].join("\n");
