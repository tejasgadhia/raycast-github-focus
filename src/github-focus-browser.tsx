import {
  Action,
  ActionPanel,
  Color,
  Icon,
  List,
  open,
  openCommandPreferences,
  openExtensionPreferences,
} from "@raycast/api";
import { useEffect, useMemo, useState } from "react";
import {
  browserDetailMarkdown,
  consumeBrowserLaunchContext,
  decorateTitle,
  getAgeColor,
  getPreferences,
  groupIssues,
  issueSearchUrl,
  maybeIcon,
  repoIssuesUrl,
  type BrowserScope,
  useGitHubFocus,
  isPinnedRepo,
} from "./lib";

export default function Command() {
  const preferences = getPreferences();
  const {
    sections,
    issues,
    staleIssues,
    pinnedIssues,
    isLoading,
    errorMessage,
    refresh,
  } = useGitHubFocus(preferences);
  const [scope, setScope] = useState<BrowserScope>(
    preferences.browserDefaultScope,
  );
  const [focusedRepoName, setFocusedRepoName] = useState<string | undefined>();

  useEffect(() => {
    void consumeBrowserLaunchContext().then((context) => {
      if (!context) return;
      if (context.scope) setScope(context.scope);
      if (context.repoName) setFocusedRepoName(context.repoName);
    });
  }, []);

  const scopedIssues = useMemo(() => {
    let nextIssues: typeof issues;

    if (scope === "work") {
      nextIssues = issues.filter((issue) => issue.accountKey === "work");
    } else if (scope === "personal") {
      nextIssues = issues.filter((issue) => issue.accountKey === "personal");
    } else if (scope === "stale") {
      nextIssues = staleIssues;
    } else if (scope === "pinned") {
      nextIssues = pinnedIssues;
    } else {
      nextIssues = issues;
    }

    if (focusedRepoName) {
      return nextIssues.filter((issue) => issue.repoName === focusedRepoName);
    }

    return nextIssues;
  }, [issues, staleIssues, pinnedIssues, scope, focusedRepoName]);

  const scopedGroups = useMemo(
    () => groupIssues(scopedIssues, preferences),
    [scopedIssues, preferences],
  );
  const focusedRepoShortName =
    issues.find((issue) => issue.repoName === focusedRepoName)?.repoShortName ??
    focusedRepoName;
  const hasConfiguredSections = sections.length > 0;
  const emptyTitle =
    errorMessage ||
    (!hasConfiguredSections
      ? "Set up GH Focus first"
      : focusedRepoName
        ? `No issues in ${focusedRepoShortName}`
        : scope === "stale"
          ? "No issues need attention"
          : scope === "pinned"
            ? "No issues from pinned repos"
            : "No issues in this scope");
  const emptyDescription =
    errorMessage ??
    (!hasConfiguredSections
      ? "Open Shared Settings, add one or two GitHub owners, and turn on the account sections you want to use."
      : focusedRepoName
        ? "Try refresh, clear the repo focus, or switch back to the broader work view."
        : scope === "stale"
          ? `Nothing is older than your ${preferences.staleDays}-day stale threshold.`
          : scope === "pinned"
            ? "Add repos to Pinned repos that stay at the top to make them appear here and at the top of the menu bar."
            : "Try a different scope or refresh.");

  return (
    <List
      isLoading={isLoading && issues.length === 0}
      isShowingDetail
      filtering={{ keepSectionOrder: true }}
      searchBarPlaceholder={
        focusedRepoShortName
          ? `Search ${focusedRepoShortName} issues`
          : "Search GH Focus issues"
      }
      searchBarAccessory={
        <List.Dropdown
          tooltip={focusedRepoShortName ? "Scope (repo focus active)" : "Scope"}
          storeValue
          value={scope}
          onChange={(value) => {
            setScope(value as BrowserScope);
            setFocusedRepoName(undefined);
          }}
        >
          <List.Dropdown.Item
            title={`${preferences.workLabel} (${issues.filter((issue) => issue.accountKey === "work").length})`}
            value="work"
          />
          <List.Dropdown.Item
            title={`Needs Attention (${staleIssues.length})`}
            value="stale"
          />
          <List.Dropdown.Item title={`All (${issues.length})`} value="all" />
          <List.Dropdown.Item
            title={`Pinned Repos (${pinnedIssues.length})`}
            value="pinned"
          />
          <List.Dropdown.Item
            title={`${preferences.personalLabel} (${issues.filter((issue) => issue.accountKey === "personal").length})`}
            value="personal"
          />
        </List.Dropdown>
      }
    >
      <List.EmptyView
        title={errorMessage ? "GH Focus could not load" : emptyTitle}
        description={emptyDescription}
        actions={
          <ActionPanel>
            {!hasConfiguredSections ? (
              <Action
                title="Open Settings Dashboard"
                onAction={() =>
                  open(
                    "raycast://extensions/github-focus/github-focus-settings",
                  )
                }
              />
            ) : null}
            {!hasConfiguredSections ? (
              <Action
                title="Open Shared Settings"
                onAction={() => void openExtensionPreferences()}
              />
            ) : null}
            <Action title="Refresh" onAction={() => void refresh(true)} />
          </ActionPanel>
        }
      />

      {scopedGroups.map((group) => (
        <List.Section
          key={group.key}
          title={
            focusedRepoName
              ? `${group.repoShortName}${group.pinned ? " ★" : ""}`
              : `${group.accountLabel} / ${group.repoShortName}${group.pinned ? " ★" : ""}`
          }
          subtitle={
            group.pinned
              ? `Pinned • ${group.items.length}`
              : String(group.items.length)
          }
        >
          {group.items.map((issue) => (
            <List.Item
              key={issue.url}
              title={decorateTitle(issue.title, preferences, "issue", issue)}
              subtitle={`#${issue.number}`}
              icon={
                maybeIcon(
                  issue.accountKey === "work" ? Icon.Building : Icon.Person,
                  issue.accountKey === "work" ? Color.Blue : Color.Green,
                  preferences,
                ) ?? undefined
              }
              accessories={[
                ...(preferences.showReasonInSubtitle
                  ? [
                      {
                        tag: {
                          value: issue.reasonLabel,
                          color: Color.SecondaryText,
                        },
                      },
                    ]
                  : []),
                ...(preferences.showAges
                  ? [
                      {
                        tag: {
                          value: issue.ageLabel,
                          color: getAgeColor(issue.ageDays, preferences),
                        },
                      },
                    ]
                  : []),
                ...(isPinnedRepo(
                  issue.repoName,
                  issue.repoShortName,
                  preferences,
                )
                  ? [{ icon: { source: Icon.Star, tintColor: Color.Yellow } }]
                  : []),
              ]}
              detail={
                <List.Item.Detail
                  markdown={browserDetailMarkdown(issue, preferences)}
                />
              }
              actions={
                <ActionPanel>
                  <Action.OpenInBrowser title="Open Issue" url={issue.url} />
                  {focusedRepoName ? (
                    <Action
                      title="Show All Repos in Current Scope"
                      icon={Icon.XMarkCircle}
                      onAction={() => setFocusedRepoName(undefined)}
                    />
                  ) : (
                    <Action
                      title={`Focus ${issue.repoShortName}`}
                      icon={Icon.Star}
                      onAction={() => setFocusedRepoName(issue.repoName)}
                    />
                  )}
                  <Action
                    title="Open Settings Dashboard"
                    icon={Icon.Sidebar}
                    onAction={() =>
                      open(
                        "raycast://extensions/github-focus/github-focus-settings",
                      )
                    }
                  />
                  <Action
                    title="Open Shared Settings"
                    icon={Icon.Gear}
                    onAction={() => void openExtensionPreferences()}
                  />
                  <Action
                    title="Open Browser Settings"
                    icon={Icon.Gear}
                    onAction={() => void openCommandPreferences()}
                  />
                  <Action
                    title="Open Repository Issues"
                    icon={Icon.ArrowRight}
                    onAction={() => open(repoIssuesUrl(issue.repoName))}
                  />
                  <Action
                    title="Open Section Search"
                    icon={Icon.ArrowRight}
                    onAction={() =>
                      open(
                        issueSearchUrl(
                          sections.find(
                            (section) => section.key === issue.accountKey,
                          )!,
                        ),
                      )
                    }
                  />
                  <Action.CopyToClipboard
                    title="Copy Issue URL"
                    content={issue.url}
                  />
                  <Action
                    title="Refresh"
                    icon={Icon.ArrowClockwise}
                    onAction={() => void refresh(true)}
                  />
                </ActionPanel>
              }
            />
          ))}
        </List.Section>
      ))}
    </List>
  );
}
