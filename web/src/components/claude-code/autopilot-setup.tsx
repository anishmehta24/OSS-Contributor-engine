"use client";

import * as React from "react";
import { Bot, Check, Copy, Plus, TerminalSquare, X } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  PREREQS,
  SIGN_IN,
  claudeCodePrompt,
  isLogin,
  parseLicenses,
  parseRepos,
  terminalCommands,
  type Os,
} from "@/lib/autopilot";

const OS_LABEL: Record<Os, string> = {
  windows: "Windows",
  macos: "macOS",
  linux: "Linux",
};
const PR_CHOICES = [1, 2, 3, 4, 5];

// The visitor's OS, read once on the client. The server snapshot is null, so
// the first render matches the HTML and the right tab appears after hydration.
const noopSubscribe = () => () => {};
function detectOs(): Os {
  const ua = navigator.userAgent;
  if (/Windows/i.test(ua)) return "windows";
  if (/Mac OS|Macintosh/i.test(ua)) return "macos";
  return "linux";
}

export type AutopilotSetupProps = {
  login: string;
  interests: string;
  /** Repos from the person's matches, best first. */
  suggestedRepos: string[];
  /** Suggested repos that start ticked. */
  preselected: string[];
};

/**
 * The /claude-code builder: pick the machine and a few options, get either a
 * prompt for Claude Code (which then runs the setup) or terminal commands.
 * Nothing is sent anywhere; the output is plain text to copy.
 */
export function AutopilotSetup({
  login: initialLogin,
  interests: initialInterests,
  suggestedRepos,
  preselected,
}: AutopilotSetupProps) {
  const detectedOs = React.useSyncExternalStore(noopSubscribe, detectOs, () => null);
  const [osChoice, setOsChoice] = React.useState<Os | null>(null);
  const os: Os = osChoice ?? detectedOs ?? "windows";

  const [login, setLogin] = React.useState(initialLogin);
  const [prsPerDay, setPrsPerDay] = React.useState(2);
  const [interests, setInterests] = React.useState(initialInterests);
  const [picked, setPicked] = React.useState<string[]>(preselected);
  const [extraRepos, setExtraRepos] = React.useState("");
  const [licenses, setLicenses] = React.useState("");
  const [mode, setMode] = React.useState<"claude" | "terminal">("claude");

  const extra = parseRepos(extraRepos);
  const repos = [...new Set([...picked, ...extra.repos])];
  const badLicenses = parseLicenses(licenses).invalid;
  const loginTrimmed = login.trim();
  const loginInvalid = loginTrimmed !== "" && !isLogin(loginTrimmed);

  const options = {
    login: loginTrimmed,
    prsPerDay,
    interests,
    repos,
    licenses,
  };
  const output =
    mode === "claude" ? claudeCodePrompt(options, os) : terminalCommands(options);

  function toggleRepo(r: string) {
    setPicked((p) => (p.includes(r) ? p.filter((x) => x !== r) : [...p, r]));
  }

  return (
    <div className="flex flex-col gap-6">
      {/* 1. Machine */}
      <Step n={1} title="Install the tools" hint="Skip what you already have.">
        <Segmented
          label="Your machine"
          value={os}
          options={(Object.keys(OS_LABEL) as Os[]).map((o) => ({
            value: o,
            label: OS_LABEL[o],
          }))}
          onChange={(v) => setOsChoice(v as Os)}
        />
        <p className="mt-4 text-sm text-muted-foreground">{PREREQS[os].note}</p>
        <CodeBlock code={PREREQS[os].commands} className="mt-2" />
        <p className="mt-4 text-sm text-muted-foreground">
          Then sign in to GitHub and to Claude Code once
          {os === "windows" ? " (in Git Bash)" : ""}:
        </p>
        <CodeBlock code={SIGN_IN} className="mt-2" />
      </Step>

      {/* 2. Options */}
      <Step n={2} title="Choose what it works on" hint="You can change all of this later in local/config.sh.">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="GitHub account" htmlFor="ap-login">
            <input
              id="ap-login"
              value={login}
              onChange={(e) => setLogin(e.target.value)}
              placeholder="the account gh is signed in as"
              autoComplete="off"
              spellCheck={false}
              aria-invalid={loginInvalid || undefined}
              className={inputClass}
            />
            {loginInvalid && (
              <p className="mt-1.5 text-xs text-destructive">
                Not a GitHub login. It is left out of the command.
              </p>
            )}
          </Field>
          <div>
            <p className={labelClass}>New PRs per day</p>
            <Segmented
              label="New PRs per day"
              value={String(prsPerDay)}
              options={PR_CHOICES.map((n) => ({ value: String(n), label: String(n) }))}
              onChange={(v) => setPrsPerDay(Number(v))}
            />
            <p className="mt-1.5 text-xs text-muted-foreground">
              Over a rolling 24 hours, each in a different repo. 1 or 2 keeps
              maintainers from seeing a burst.
            </p>
          </div>
        </div>

        <Field label="What you'd like to work on" htmlFor="ap-interests" className="mt-5">
          <input
            id="ap-interests"
            value={interests}
            onChange={(e) => setInterests(e.target.value)}
            placeholder="e.g. Python CLIs, data tooling, testing"
            className={inputClass}
          />
        </Field>

        <div className="mt-5">
          <p className={labelClass}>Repos to always consider</p>
          {suggestedRepos.length > 0 && (
            <>
              <p className="mb-2 text-xs text-muted-foreground">
                From your matches. Click the ones you want.
              </p>
              <div className="flex flex-wrap gap-1.5">
                {suggestedRepos.map((r) => {
                  const on = picked.includes(r);
                  return (
                    <button
                      key={r}
                      type="button"
                      onClick={() => toggleRepo(r)}
                      aria-pressed={on}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-md border px-2 py-1 font-mono text-xs transition-colors",
                        on
                          ? "border-primary/40 bg-primary/10 text-primary"
                          : "border-border bg-secondary text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {on ? <X className="size-3" /> : <Plus className="size-3" />}
                      {r}
                    </button>
                  );
                })}
              </div>
            </>
          )}
          <input
            aria-label="More repos"
            value={extraRepos}
            onChange={(e) => setExtraRepos(e.target.value)}
            placeholder="owner/name or GitHub links, separated by spaces (optional)"
            spellCheck={false}
            className={cn(inputClass, "mt-2 font-mono")}
          />
          {extra.invalid.length > 0 && (
            <p className="mt-1.5 text-xs text-destructive">
              Left out (not owner/name): {extra.invalid.join(", ")}
            </p>
          )}
          <p className="mt-1.5 text-xs text-muted-foreground">
            Optional. Repos where you already have merged PRs come first anyway,
            and a weekly search adds more that fit you.
          </p>
        </div>

        <Field label="Only these licenses" htmlFor="ap-licenses" className="mt-5">
          <input
            id="ap-licenses"
            value={licenses}
            onChange={(e) => setLicenses(e.target.value)}
            placeholder="SPDX ids, e.g. MIT Apache-2.0 (optional, empty = any)"
            spellCheck={false}
            className={cn(inputClass, "font-mono")}
          />
          {badLicenses.length > 0 && (
            <p className="mt-1.5 text-xs text-destructive">
              Left out: {badLicenses.join(", ")}
            </p>
          )}
        </Field>
      </Step>

      {/* 3. Output */}
      <Step n={3} title="Connect it" hint="Paste one of these. Both do the same setup.">
        <Segmented
          label="How to run the setup"
          value={mode}
          options={[
            { value: "claude", label: "Ask Claude Code", icon: <Bot className="size-3.5" /> },
            { value: "terminal", label: "Terminal", icon: <TerminalSquare className="size-3.5" /> },
          ]}
          onChange={(v) => setMode(v as "claude" | "terminal")}
        />
        <p className="mt-4 text-sm text-muted-foreground">
          {mode === "claude"
            ? "Start claude in any folder and paste this. It clones the repo, runs the setup, installs anything missing, and asks you only for what needs you."
            : os === "windows"
              ? "Paste into Git Bash. setup.sh asks for anything not filled in here (your commit name and email default to your git config)."
              : "Paste into a terminal. setup.sh asks for anything not filled in here (your commit name and email default to your git config)."}
        </p>
        <CodeBlock
          code={output}
          wrap={mode === "claude"}
          className="mt-2"
          copyLabel={mode === "claude" ? "Copy prompt" : "Copy commands"}
        />
      </Step>
    </div>
  );
}

const labelClass =
  "mb-2 block font-mono text-[0.65rem] uppercase tracking-[0.15em] text-muted-foreground";
const inputClass =
  "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none aria-invalid:border-destructive";

function Step({
  n,
  title,
  hint,
  children,
}: {
  n: number;
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-border bg-card p-5 sm:p-6">
      <div className="mb-5 flex items-baseline gap-3">
        <span className="font-mono text-sm text-muted-foreground">
          {String(n).padStart(2, "0")}
        </span>
        <div>
          <h2 className="text-xl font-medium">{title}</h2>
          {hint && <p className="mt-0.5 text-sm text-muted-foreground">{hint}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

function Field({
  label,
  htmlFor,
  className,
  children,
}: {
  label: string;
  htmlFor: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className={labelClass}>
        {label}
      </label>
      {children}
    </div>
  );
}

function Segmented({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { value: string; label: string; icon?: React.ReactNode }[];
  onChange: (value: string) => void;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex flex-wrap gap-1 rounded-lg border border-border bg-muted/40 p-1"
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "inline-flex min-w-9 items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
            value === o.value
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {o.icon}
          {o.label}
        </button>
      ))}
    </div>
  );
}

function CodeBlock({
  code,
  wrap = false,
  className,
  copyLabel = "Copy",
}: {
  code: string;
  wrap?: boolean;
  className?: string;
  copyLabel?: string;
}) {
  const [copied, setCopied] = React.useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Copy failed. Select the text and copy it by hand.");
    }
  }

  return (
    <div
      className={cn(
        "overflow-hidden rounded-lg border border-white/10 bg-[oklch(0.17_0.008_320)]",
        className,
      )}
    >
      <div className="flex justify-end border-b border-white/10 px-2 py-1.5">
        <button
          type="button"
          onClick={copy}
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-white/70 transition-colors hover:bg-white/10 hover:text-white"
        >
          {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
          {copied ? "Copied" : copyLabel}
        </button>
      </div>
      <pre
        className={cn(
          "overflow-x-auto p-4 font-mono text-[0.8rem] leading-relaxed text-white/90",
          wrap && "whitespace-pre-wrap break-words",
        )}
      >
        {code}
      </pre>
    </div>
  );
}
