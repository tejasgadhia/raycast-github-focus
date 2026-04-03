import {
  Action,
  ActionPanel,
  Color,
  Icon,
  List,
  open,
  openExtensionPreferences,
} from "@raycast/api";
import { getPreferences, type Preferences } from "./lib";

function boolLabel(value: boolean): string {
  return value ? "On" : "Off";
}

function repoListLabel(values: Set<string>): string {
  return values.size > 0 ? Array.from(values).join(", ") : "None";
}

function accountMarkdown(
  label: string,
  owner: string,
  mode: string,
  user: string,
  enabled: boolean,
) {
  return [
    `# ${label} Account`,
    "",
    `- Status: ${enabled ? "Shown" : "Hidden"}`,
    `- GitHub owner: ${owner}`,
    `- Match rule: ${mode}`,
    `- GitHub user: ${user}`,
    "",
    "Use Shared Settings to change account owners, labels, rules, or visibility.",
  ].join("\n");
}

function markdown(title: string, lines: string[], note: string) {
  return [`# ${title}`, "", ...lines.map((line) => `- ${line}`), "", note].join(
    "\n",
  );
}

function sharedSettingsAction() {
  return (
    <Action
      title="Open Shared Settings"
      icon={Icon.Gear}
      onAction={() => void openExtensionPreferences()}
    />
  );
}

function openCommandAction(title: string, commandName: string, icon: Icon) {
  return (
    <Action
      title={title}
      icon={icon}
      onAction={() => open(`raycast://extensions/github-focus/${commandName}`)}
    />
  );
}

function menuSettingsAction() {
  return openCommandAction("Open GH Focus", "github-focus", Icon.AppWindow);
}

function browserSettingsAction() {
  return openCommandAction(
    "Open GH Focus Browser",
    "github-focus-browser",
    Icon.Sidebar,
  );
}

function menuTitleLabel(preferences: Preferences): string {
  switch (preferences.menuBarTitleMode) {
    case "split":
      return "Work / Personal counts";
    case "labeled":
      return "W and P short labels";
    case "total":
      return "Total issue count only";
    case "stale":
      return "Needs Attention count only";
    case "work":
      return "Work count only";
    case "personal":
      return "Personal count only";
  }
}

function iconModeLabel(preferences: Preferences): string {
  switch (preferences.iconMode) {
    case "icons":
      return "Raycast icons";
    case "emoji":
      return "Emoji labels";
    case "minimal":
      return "Plain text only";
  }
}

function browserScopeLabel(preferences: Preferences): string {
  switch (preferences.browserDefaultScope) {
    case "all":
      return "All issues";
    case "work":
      return `${preferences.workLabel} only`;
    case "personal":
      return `${preferences.personalLabel} only`;
    case "stale":
      return "Needs Attention first";
    case "pinned":
      return "Pinned repos only";
  }
}

function onboardingMarkdown(preferences: Preferences) {
  return [
    "# Start Here",
    "",
    "1. Open Shared Settings.",
    "2. Set one or both GitHub owners.",
    `3. Turn on \`${preferences.workLabel}\` or \`${preferences.personalLabel}\` after the owners are set.`,
    "4. Optionally pin your most important repos.",
    "5. Use GH Focus Browser as the deeper workspace.",
    "",
    "The public repo ships with neutral defaults, so nothing personal or company-specific is prefilled.",
  ].join("\n");
}

export default function Command() {
  const preferences = getPreferences();

  return (
    <List isShowingDetail searchBarPlaceholder="GH Focus settings">
      <List.Section title="Start Here">
        <List.Item
          title="Onboarding"
          subtitle="Set owners, turn on the sections you want, then optionally pin repos"
          icon={{ source: Icon.Rocket, tintColor: Color.Blue }}
          detail={
            <List.Item.Detail markdown={onboardingMarkdown(preferences)} />
          }
          actions={
            <ActionPanel>
              {sharedSettingsAction()}
              {menuSettingsAction()}
              {browserSettingsAction()}
            </ActionPanel>
          }
        />
      </List.Section>

      <List.Section title="Settings Home">
        <List.Item
          title="Where to edit things"
          subtitle="Use this screen to review everything, then jump to the right preferences pane"
          icon={{ source: Icon.Gear, tintColor: Color.SecondaryText }}
          detail={
            <List.Item.Detail
              markdown={markdown(
                "GH Focus Settings",
                [
                  "Shared Settings holds accounts, Needs Attention rules, repo priority, and the GitHub CLI path.",
                  "GH Focus holds the menu bar display settings.",
                  "GH Focus Browser holds the browser defaults.",
                ],
                "Raycast keeps those settings in separate preference panes. This dashboard puts them back in one obvious place.",
              )}
            />
          }
          actions={
            <ActionPanel>
              {sharedSettingsAction()}
              {menuSettingsAction()}
              {browserSettingsAction()}
            </ActionPanel>
          }
        />
      </List.Section>

      <List.Section title="Accounts">
        <List.Item
          title={preferences.workLabel}
          subtitle={`${preferences.workOwner} • ${preferences.workMode} • ${boolLabel(preferences.showWorkSection)}`}
          icon={{ source: Icon.Building, tintColor: Color.Blue }}
          detail={
            <List.Item.Detail
              markdown={accountMarkdown(
                preferences.workLabel,
                preferences.workOwner,
                preferences.workMode,
                preferences.workUser,
                preferences.showWorkSection,
              )}
            />
          }
          actions={
            <ActionPanel>
              {sharedSettingsAction()}
              {menuSettingsAction()}
              {browserSettingsAction()}
            </ActionPanel>
          }
        />
        <List.Item
          title={preferences.personalLabel}
          subtitle={`${preferences.personalOwner} • ${preferences.personalMode} • ${boolLabel(preferences.showPersonalSection)}`}
          icon={{ source: Icon.Person, tintColor: Color.Green }}
          detail={
            <List.Item.Detail
              markdown={accountMarkdown(
                preferences.personalLabel,
                preferences.personalOwner,
                preferences.personalMode,
                preferences.personalUser,
                preferences.showPersonalSection,
              )}
            />
          }
          actions={
            <ActionPanel>
              {sharedSettingsAction()}
              {menuSettingsAction()}
              {browserSettingsAction()}
            </ActionPanel>
          }
        />
      </List.Section>

      <List.Section title="Needs Attention Rules">
        <List.Item
          title="Needs Attention"
          subtitle={`${boolLabel(preferences.showNeedsAttention)} • Split: ${boolLabel(preferences.splitNeedsAttentionByAccount)} • ${preferences.staleDays}d stale`}
          icon={{ source: Icon.ExclamationMark, tintColor: Color.Orange }}
          detail={
            <List.Item.Detail
              markdown={markdown(
                "Needs Attention Rules",
                [
                  `Show Needs Attention: ${boolLabel(preferences.showNeedsAttention)}`,
                  `Split by account: ${boolLabel(preferences.splitNeedsAttentionByAccount)}`,
                  `Issue becomes stale after: ${preferences.staleDays} day(s)`,
                  `Menu bar stale issue limit: ${preferences.maxStaleItems}`,
                ],
                "Use Shared Settings to tune what counts as stale and how much of that section to show.",
              )}
            />
          }
          actions={
            <ActionPanel>
              {sharedSettingsAction()}
              {menuSettingsAction()}
              {browserSettingsAction()}
            </ActionPanel>
          }
        />
      </List.Section>

      <List.Section title="Repo Prioritization">
        <List.Item
          title="Pinned and hidden repos"
          subtitle={`${preferences.repoSortMode} • Pinned: ${preferences.pinRepos.size} • Hidden: ${preferences.hideRepos.size}`}
          icon={{ source: Icon.Star, tintColor: Color.Yellow }}
          detail={
            <List.Item.Detail
              markdown={markdown(
                "Repo Prioritization",
                [
                  `Repo order: ${preferences.repoSortMode}`,
                  `Pinned repos: ${repoListLabel(preferences.pinRepos)}`,
                  `Hidden repos: ${repoListLabel(preferences.hideRepos)}`,
                ],
                "Use Shared Settings to move repos to the top or remove them from both commands completely.",
              )}
            />
          }
          actions={
            <ActionPanel>
              {sharedSettingsAction()}
              {menuSettingsAction()}
              {browserSettingsAction()}
            </ActionPanel>
          }
        />
      </List.Section>

      <List.Section title="Menu Bar Display">
        <List.Item
          title="Menu bar view"
          subtitle={`${menuTitleLabel(preferences)} • ${iconModeLabel(preferences)} • ${preferences.maxItemsPerRepo} rows per repo`}
          icon={{ source: Icon.List, tintColor: Color.SecondaryText }}
          detail={
            <List.Item.Detail
              markdown={markdown(
                "Menu Bar Display",
                [
                  `Title mode: ${menuTitleLabel(preferences)}`,
                  `Visual mode: ${iconModeLabel(preferences)}`,
                  `Issue rows per repo: ${preferences.maxItemsPerRepo}`,
                ],
                "Open GH Focus to change the menu bar display preferences.",
              )}
            />
          }
          actions={
            <ActionPanel>
              {menuSettingsAction()}
              {sharedSettingsAction()}
              {browserSettingsAction()}
            </ActionPanel>
          }
        />
      </List.Section>

      <List.Section title="Browser Defaults">
        <List.Item
          title="Browser view"
          subtitle={`${browserScopeLabel(preferences)} • Ages: ${boolLabel(preferences.showAges)} • Match reason: ${boolLabel(preferences.showReasonInSubtitle)}`}
          icon={{ source: Icon.Sidebar, tintColor: Color.SecondaryText }}
          detail={
            <List.Item.Detail
              markdown={markdown(
                "Browser Defaults",
                [
                  `Default scope: ${browserScopeLabel(preferences)}`,
                  `Show issue ages: ${boolLabel(preferences.showAges)}`,
                  `Show match reason: ${boolLabel(preferences.showReasonInSubtitle)}`,
                ],
                "Open GH Focus Browser to change the browser preferences.",
              )}
            />
          }
          actions={
            <ActionPanel>
              {browserSettingsAction()}
              {sharedSettingsAction()}
              {menuSettingsAction()}
            </ActionPanel>
          }
        />
      </List.Section>

      <List.Section title="Advanced / CLI">
        <List.Item
          title="GitHub CLI path"
          subtitle={preferences.ghPath ?? "Automatic detection"}
          icon={{ source: Icon.Terminal, tintColor: Color.SecondaryText }}
          detail={
            <List.Item.Detail
              markdown={markdown(
                "Advanced / CLI",
                [
                  `Explicit GitHub CLI path: ${preferences.ghPath ?? "Automatic detection"}`,
                ],
                "Only set this if Raycast cannot find gh on its own.",
              )}
            />
          }
          actions={
            <ActionPanel>
              {sharedSettingsAction()}
              {menuSettingsAction()}
              {browserSettingsAction()}
            </ActionPanel>
          }
        />
      </List.Section>
    </List>
  );
}
