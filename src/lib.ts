import {
  Color,
  getPreferenceValues,
  Icon,
  LocalStorage,
  open,
  showToast,
  Toast,
} from "@raycast/api";
import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { promisify } from "node:util";
import { useEffect, useMemo, useState } from "react";

const execFileAsync = promisify(execFile);
const FALLBACK_PATH =
  "/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/opt/homebrew/sbin:/usr/local/sbin";

export type AccountKey = "personal" | "work";
export type ModeKey =
  | "author"
  | "assignee"
  | "involves"
  | "mentions"
  | "commenter"
  | "all";
export type TitleMode =
  | "split"
  | "labeled"
  | "total"
  | "stale"
  | "work"
  | "personal";
export type IconMode = "icons" | "emoji" | "minimal";
export type RepoSortMode =
  | "pinned-count-recent"
  | "pinned-recent"
  | "pinned-name"
  | "recent"
  | "name";
export type BrowserScope = "all" | "work" | "personal" | "stale" | "pinned";
export type BrowserLaunchContext = {
  scope?: BrowserScope;
  repoName?: string;
};

export type RawPreferences = {
  ghPath?: string;
  menuBarTitleMode?: TitleMode;
  iconMode?: IconMode;
  repoSortMode: RepoSortMode;
  browserDefaultScope?: BrowserScope;
  staleDays: string;
  maxStaleItems: string;
  maxItemsPerRepo?: string;
  showNeedsAttention?: boolean;
  splitNeedsAttentionByAccount?: boolean;
  showWorkSection?: boolean;
  showPersonalSection?: boolean;
  showAges?: boolean;
  showReasonInSubtitle?: boolean;
  pinRepos?: string;
  hideRepos?: string;
  workOwner: string;
  workLabel: string;
  workMode: ModeKey;
  workUser: string;
  personalOwner: string;
  personalLabel: string;
  personalMode: ModeKey;
  personalUser: string;
};

export type Preferences = {
  ghPath?: string;
  menuBarTitleMode: TitleMode;
  iconMode: IconMode;
  repoSortMode: RepoSortMode;
  browserDefaultScope: BrowserScope;
  staleDays: number;
  maxStaleItems: number;
  maxItemsPerRepo: number;
  showNeedsAttention: boolean;
  splitNeedsAttentionByAccount: boolean;
  showWorkSection: boolean;
  showPersonalSection: boolean;
  showAges: boolean;
  showReasonInSubtitle: boolean;
  pinRepos: Set<string>;
  hideRepos: Set<string>;
  workOwner: string;
  workLabel: string;
  workMode: ModeKey;
  workUser: string;
  personalOwner: string;
  personalLabel: string;
  personalMode: ModeKey;
  personalUser: string;
};

export type SectionConfig = {
  key: AccountKey;
  label: string;
  owner: string;
  mode: ModeKey;
  user: string;
  icon: Icon;
  color: Color;
  reasonLabel: string;
};

type GitHubSearchItem = {
  number: number;
  repository: {
    name: string;
    nameWithOwner: string;
  };
  title: string;
  updatedAt: string;
  url: string;
};

export type IssueItem = {
  accountKey: AccountKey;
  accountLabel: string;
  owner: string;
  repoName: string;
  repoShortName: string;
  title: string;
  number: number;
  updatedAt: string;
  updatedMs: number;
  url: string;
  reasonLabel: string;
  ageLabel: string;
  ageDays: number;
};

type CachedPayload = {
  issues: IssueItem[];
  savedAt: string;
};

const BROWSER_LAUNCH_CONTEXT_KEY = "github-focus.browser-launch-context";

export type IssueGroup = {
  key: string;
  items: IssueItem[];
  accountKey: AccountKey;
  accountLabel: string;
  repoName: string;
  repoShortName: string;
  newestUpdatedMs: number;
  pinned: boolean;
};

function parsePositiveInt(value: string | undefined, fallback: number): number {
  const parsed = Number.parseInt((value ?? "").trim(), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function normalizeUser(value: string | undefined): string {
  const trimmed = (value ?? "").trim();
  return trimmed || "@me";
}

function normalizeOwner(value: string | undefined): string {
  return (value ?? "").trim();
}

function normalizeList(value: string | undefined): Set<string> {
  return new Set(
    (value ?? "")
      .split(/[\n,]/)
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean),
  );
}

function relationLabel(mode: ModeKey): string {
  switch (mode) {
    case "assignee":
      return "Assigned";
    case "author":
      return "Created";
    case "involves":
      return "Involved";
    case "mentions":
      return "Mentioned";
    case "commenter":
      return "Commented";
    case "all":
      return "Open";
  }
}

export function getPreferences(): Preferences {
  const raw = getPreferenceValues<RawPreferences>();
  return {
    ghPath: raw.ghPath?.trim() || undefined,
    menuBarTitleMode: raw.menuBarTitleMode || "split",
    iconMode: raw.iconMode || "icons",
    repoSortMode: raw.repoSortMode || "pinned-count-recent",
    browserDefaultScope: raw.browserDefaultScope || "work",
    staleDays: parsePositiveInt(raw.staleDays, 7),
    maxStaleItems: parsePositiveInt(raw.maxStaleItems, 8),
    maxItemsPerRepo: parsePositiveInt(raw.maxItemsPerRepo, 5),
    showNeedsAttention: raw.showNeedsAttention !== false,
    splitNeedsAttentionByAccount: raw.splitNeedsAttentionByAccount !== false,
    showWorkSection: raw.showWorkSection === true,
    showPersonalSection: raw.showPersonalSection === true,
    showAges: raw.showAges !== false,
    showReasonInSubtitle: raw.showReasonInSubtitle !== false,
    pinRepos: normalizeList(raw.pinRepos),
    hideRepos: normalizeList(raw.hideRepos),
    workOwner: normalizeOwner(raw.workOwner),
    workLabel: raw.workLabel.trim() || "Work",
    workMode: raw.workMode || "assignee",
    workUser: normalizeUser(raw.workUser),
    personalOwner: normalizeOwner(raw.personalOwner),
    personalLabel: raw.personalLabel.trim() || "Personal",
    personalMode: raw.personalMode || "author",
    personalUser: normalizeUser(raw.personalUser),
  };
}

export function buildSections(preferences: Preferences): SectionConfig[] {
  const built: SectionConfig[] = [];

  if (preferences.showWorkSection && preferences.workOwner) {
    built.push({
      key: "work",
      label: preferences.workLabel,
      owner: preferences.workOwner,
      mode: preferences.workMode,
      user: preferences.workUser,
      icon: Icon.Building,
      color: Color.Blue,
      reasonLabel: relationLabel(preferences.workMode),
    });
  }

  if (preferences.showPersonalSection && preferences.personalOwner) {
    built.push({
      key: "personal",
      label: preferences.personalLabel,
      owner: preferences.personalOwner,
      mode: preferences.personalMode,
      user: preferences.personalUser,
      icon: Icon.Person,
      color: Color.Green,
      reasonLabel: relationLabel(preferences.personalMode),
    });
  }

  return built;
}

function resolveGhPath(preferences: Preferences): string | undefined {
  const candidates = [
    preferences.ghPath,
    process.env.GITHUB_FOCUS_GH_PATH,
    "/opt/homebrew/bin/gh",
    "/usr/local/bin/gh",
    "/usr/bin/gh",
  ].filter(Boolean) as string[];

  return candidates.find((candidate) => existsSync(candidate));
}

function ageInfo(updatedAt: string): { ageLabel: string; ageDays: number } {
  const updatedMs = new Date(updatedAt).getTime();
  const diffMs = Date.now() - updatedMs;
  const diffMinutes = Math.max(0, Math.floor(diffMs / 60000));
  const diffHours = Math.floor(diffMinutes / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffDays > 0) return { ageLabel: `${diffDays}d`, ageDays: diffDays };
  if (diffHours > 0) return { ageLabel: `${diffHours}h`, ageDays: 0 };
  if (diffMinutes > 0) return { ageLabel: `${diffMinutes}m`, ageDays: 0 };
  return { ageLabel: "now", ageDays: 0 };
}

export function getAgeColor(ageDays: number, preferences: Preferences): Color {
  const hotThreshold = Math.max(30, preferences.staleDays * 2);
  if (ageDays >= hotThreshold) return Color.Red;
  if (ageDays >= preferences.staleDays) return Color.Orange;
  return Color.SecondaryText;
}

function repoMatchesList(
  repoName: string,
  repoShortName: string,
  values: Set<string>,
): boolean {
  const full = repoName.toLowerCase();
  const short = repoShortName.toLowerCase();
  return values.has(full) || values.has(short);
}

export function isPinnedRepo(
  repoName: string,
  repoShortName: string,
  preferences: Preferences,
): boolean {
  return repoMatchesList(repoName, repoShortName, preferences.pinRepos);
}

function isHiddenRepo(
  repoName: string,
  repoShortName: string,
  preferences: Preferences,
): boolean {
  return repoMatchesList(repoName, repoShortName, preferences.hideRepos);
}

function applyRepoFilters(
  issues: IssueItem[],
  preferences: Preferences,
): IssueItem[] {
  return issues.filter(
    (issue) => !isHiddenRepo(issue.repoName, issue.repoShortName, preferences),
  );
}

async function runGitHubSearch(
  config: SectionConfig,
  preferences: Preferences,
): Promise<IssueItem[]> {
  const ghPath = resolveGhPath(preferences);
  if (!ghPath) {
    throw new Error(
      "GitHub CLI not found. Set Explicit path to the GitHub CLI in preferences if needed.",
    );
  }

  const args = [
    "search",
    "issues",
    "--owner",
    config.owner,
    "--state",
    "open",
    "--limit",
    "100",
    "--sort",
    "updated",
    "--order",
    "desc",
    "--json",
    "repository,title,url,number,updatedAt",
  ];

  if (config.mode !== "all") {
    args.splice(4, 0, `--${config.mode}`, config.user);
  }

  const env = {
    ...process.env,
    PATH: `${FALLBACK_PATH}:${process.env.PATH ?? ""}`,
  };

  const { stdout } = await execFileAsync(ghPath, args, { env });
  const parsed = JSON.parse(stdout) as GitHubSearchItem[];

  return parsed.map((item) => {
    const { ageLabel, ageDays } = ageInfo(item.updatedAt);
    return {
      accountKey: config.key,
      accountLabel: config.label,
      owner: config.owner,
      repoName: item.repository.nameWithOwner,
      repoShortName: item.repository.name,
      title: item.title,
      number: item.number,
      updatedAt: item.updatedAt,
      updatedMs: new Date(item.updatedAt).getTime(),
      url: item.url,
      reasonLabel: config.reasonLabel,
      ageLabel,
      ageDays,
    };
  });
}

async function fetchIssues(
  sections: SectionConfig[],
  preferences: Preferences,
): Promise<CachedPayload> {
  const results = await Promise.all(
    sections.map((section) => runGitHubSearch(section, preferences)),
  );
  return {
    issues: results.flat(),
    savedAt: new Date().toISOString(),
  };
}

function cacheKey(preferences: Preferences): string {
  const parts = [
    preferences.workOwner,
    preferences.workMode,
    preferences.workUser,
    preferences.personalOwner,
    preferences.personalMode,
    preferences.personalUser,
    preferences.showWorkSection ? "1" : "0",
    preferences.showPersonalSection ? "1" : "0",
  ];
  return `github-focus.cached-issues.${parts.join(".")}`;
}

export function groupIssues(
  issues: IssueItem[],
  preferences: Preferences,
): IssueGroup[] {
  const groups = new Map<string, IssueItem[]>();

  for (const issue of issues) {
    const key = `${issue.accountKey}:${issue.repoName}`;
    const existing = groups.get(key) ?? [];
    existing.push(issue);
    groups.set(key, existing);
  }

  return Array.from(groups.entries())
    .map(([key, items]) => ({
      key,
      items: items.sort((left, right) => right.updatedMs - left.updatedMs),
      accountKey: items[0].accountKey,
      accountLabel: items[0].accountLabel,
      repoName: items[0].repoName,
      repoShortName: items[0].repoShortName,
      newestUpdatedMs: Math.max(...items.map((item) => item.updatedMs)),
      pinned: isPinnedRepo(
        items[0].repoName,
        items[0].repoShortName,
        preferences,
      ),
    }))
    .sort((left, right) => {
      if (left.accountKey !== right.accountKey) {
        return left.accountKey === "work" ? -1 : 1;
      }

      if (left.pinned !== right.pinned) return left.pinned ? -1 : 1;

      switch (preferences.repoSortMode) {
        case "pinned-name":
        case "name":
          return left.repoShortName.localeCompare(right.repoShortName);
        case "pinned-recent":
        case "recent":
          return (
            right.newestUpdatedMs - left.newestUpdatedMs ||
            right.items.length - left.items.length
          );
        case "pinned-count-recent":
        default:
          return (
            right.items.length - left.items.length ||
            right.newestUpdatedMs - left.newestUpdatedMs ||
            left.repoShortName.localeCompare(right.repoShortName)
          );
      }
    });
}

export function issueSubtitle(
  issue: IssueItem,
  preferences: Preferences,
  includeRepo = false,
): string {
  const parts: string[] = [`#${issue.number}`];
  if (includeRepo) parts.push(issue.repoShortName);
  if (preferences.showReasonInSubtitle) parts.push(issue.reasonLabel);
  if (preferences.showAges) parts.push(issue.ageLabel);
  return parts.join(" • ");
}

function emojiPrefix(
  kind: "work" | "personal" | "attention" | "repo" | "issue",
  issue?: IssueItem,
): string {
  if (kind === "work") return "🏢";
  if (kind === "personal") return "👤";
  if (kind === "attention") return "⚠️";
  if (kind === "repo") return "📁";
  if (issue && issue.ageDays >= 30) return "🔴";
  if (issue && issue.ageDays >= 7) return "🟠";
  return "•";
}

export function decorateTitle(
  title: string,
  preferences: Preferences,
  kind: "work" | "personal" | "attention" | "repo" | "issue",
  issue?: IssueItem,
): string {
  if (preferences.iconMode !== "emoji") return title;
  return `${emojiPrefix(kind, issue)} ${title}`;
}

export function maybeIcon(
  source: Icon,
  tintColor: Color,
  preferences: Preferences,
) {
  if (preferences.iconMode !== "icons") return undefined;
  return { source, tintColor };
}

export function barTitle(
  issues: IssueItem[],
  preferences: Preferences,
): string {
  const workCount = issues.filter(
    (issue) => issue.accountKey === "work",
  ).length;
  const personalCount = issues.filter(
    (issue) => issue.accountKey === "personal",
  ).length;
  const staleCount = issues.filter(
    (issue) => issue.ageDays >= preferences.staleDays,
  ).length;

  switch (preferences.menuBarTitleMode) {
    case "total":
      return String(issues.length);
    case "stale":
      return `S${staleCount}`;
    case "work":
      return `W${workCount}`;
    case "personal":
      return `P${personalCount}`;
    case "labeled":
      return `W${workCount} P${personalCount}`;
    case "split":
    default:
      return `${workCount}/${personalCount}`;
  }
}

export function tooltipText(
  issues: IssueItem[],
  preferences: Preferences,
  savedAt?: string,
  errorMessage?: string,
): string {
  const workCount = issues.filter(
    (issue) => issue.accountKey === "work",
  ).length;
  const personalCount = issues.filter(
    (issue) => issue.accountKey === "personal",
  ).length;
  const staleCount = issues.filter(
    (issue) => issue.ageDays >= preferences.staleDays,
  ).length;
  const pinnedRepoCount = new Set(
    issues
      .filter((issue) =>
        isPinnedRepo(issue.repoName, issue.repoShortName, preferences),
      )
      .map((issue) => issue.repoName.toLowerCase()),
  ).size;

  const parts = [
    `${preferences.workLabel} ${workCount}`,
    `${preferences.personalLabel} ${personalCount}`,
    `Needs Attention ${staleCount}`,
    `Pinned Repos ${pinnedRepoCount}`,
    `Stale After ${preferences.staleDays}d`,
  ];
  if (savedAt) parts.push(`Updated ${new Date(savedAt).toLocaleTimeString()}`);
  if (errorMessage) parts.push(`Error: ${errorMessage}`);
  return parts.join(" • ");
}

export function repoIssuesUrl(repoName: string): string {
  return `https://github.com/${repoName}/issues`;
}

export async function openBrowserWithContext(
  context?: BrowserLaunchContext,
): Promise<void> {
  if (context) {
    await LocalStorage.setItem(
      BROWSER_LAUNCH_CONTEXT_KEY,
      JSON.stringify(context),
    );
  } else {
    await LocalStorage.removeItem(BROWSER_LAUNCH_CONTEXT_KEY);
  }

  await open("raycast://extensions/github-focus/github-focus-browser");
}

export async function consumeBrowserLaunchContext(): Promise<
  BrowserLaunchContext | undefined
> {
  const raw = await LocalStorage.getItem<string>(BROWSER_LAUNCH_CONTEXT_KEY);
  if (!raw) return undefined;

  await LocalStorage.removeItem(BROWSER_LAUNCH_CONTEXT_KEY);

  try {
    return JSON.parse(raw) as BrowserLaunchContext;
  } catch {
    return undefined;
  }
}

export function issueSearchUrl(section: SectionConfig): string {
  const queryParts = [
    `is:issue`,
    `is:open`,
    `archived:false`,
    `user:${section.owner}`,
  ];
  if (section.mode !== "all") {
    queryParts.push(`${section.mode}:${section.user}`);
  }
  return `https://github.com/issues?q=${encodeURIComponent(queryParts.join(" "))}`;
}

export function browserDetailMarkdown(
  issue: IssueItem,
  preferences: Preferences,
): string {
  const pinned = isPinnedRepo(issue.repoName, issue.repoShortName, preferences);
  const stale = issue.ageDays >= preferences.staleDays;

  return [
    `# ${issue.title}`,
    "",
    `- Issue: [#${issue.number}](${issue.url})`,
    `- Account: ${issue.accountLabel}`,
    `- Repository: ${issue.repoName}`,
    `- Why it is here: ${issue.reasonLabel}`,
    `- Updated: ${new Date(issue.updatedAt).toLocaleString()}`,
    `- Age: ${issue.ageLabel}`,
    `- Needs Attention: ${stale ? `Yes (older than ${preferences.staleDays} days)` : "No"}`,
    `- Repo Priority: ${pinned ? "Pinned" : "Standard"}`,
  ].join("\n");
}

export function useGitHubFocus(preferences: Preferences) {
  const sections = useMemo(() => buildSections(preferences), [preferences]);
  const storageKey = useMemo(() => cacheKey(preferences), [preferences]);

  const [rawIssues, setRawIssues] = useState<IssueItem[]>([]);
  const [savedAt, setSavedAt] = useState<string | undefined>();
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoadedCache, setHasLoadedCache] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | undefined>();

  async function loadCache() {
    const cached = await LocalStorage.getItem<string>(storageKey);
    if (!cached) {
      setHasLoadedCache(true);
      return;
    }

    try {
      const parsed = JSON.parse(cached) as CachedPayload;
      setRawIssues(parsed.issues);
      setSavedAt(parsed.savedAt);
    } catch {
      await LocalStorage.removeItem(storageKey);
    } finally {
      setHasLoadedCache(true);
    }
  }

  async function refresh(showSuccessToast = false) {
    try {
      const payload = await fetchIssues(sections, preferences);
      setRawIssues(payload.issues);
      setSavedAt(payload.savedAt);
      setErrorMessage(undefined);
      await LocalStorage.setItem(storageKey, JSON.stringify(payload));
      if (showSuccessToast) {
        await showToast({
          style: Toast.Style.Success,
          title: "GH Focus refreshed",
          message: `${payload.issues.length} issues loaded`,
        });
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      setErrorMessage(message);
      if (showSuccessToast || rawIssues.length === 0) {
        await showToast({
          style: Toast.Style.Failure,
          title: "GH Focus failed to load",
          message,
        });
      }
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadCache();
  }, [storageKey]);

  useEffect(() => {
    if (!hasLoadedCache) return;
    void refresh(false);
  }, [hasLoadedCache, storageKey]);

  const issues = useMemo(
    () => applyRepoFilters(rawIssues, preferences),
    [rawIssues, preferences],
  );
  const groups = useMemo(
    () => groupIssues(issues, preferences),
    [issues, preferences],
  );
  const staleIssues = useMemo(
    () =>
      issues
        .filter((issue) => issue.ageDays >= preferences.staleDays)
        .sort((left, right) => right.ageDays - left.ageDays),
    [issues, preferences],
  );
  const pinnedIssues = useMemo(
    () =>
      issues.filter((issue) =>
        isPinnedRepo(issue.repoName, issue.repoShortName, preferences),
      ),
    [issues, preferences],
  );

  return {
    sections,
    issues,
    groups,
    staleIssues,
    pinnedIssues,
    savedAt,
    isLoading,
    errorMessage,
    refresh,
  };
}
