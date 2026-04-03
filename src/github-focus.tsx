import {
  Color,
  Icon,
  MenuBarExtra,
  open,
  openCommandPreferences,
  openExtensionPreferences,
} from "@raycast/api";
import {
  barTitle,
  buildSections,
  openBrowserWithContext,
  decorateTitle,
  getAgeColor,
  getPreferences,
  type IssueGroup,
  type IssueItem,
  type Preferences,
  issueSearchUrl,
  issueSubtitle,
  maybeIcon,
  repoIssuesUrl,
  tooltipText,
  useGitHubFocus,
} from "./lib";

function RepoSection({
  title,
  icon,
  tintColor,
  groups,
  preferences,
}: {
  title: string;
  icon: Icon;
  tintColor: Color;
  groups: IssueGroup[];
  preferences: Preferences;
}) {
  if (groups.length === 0) return null;

  const issueCount = groups.reduce((sum, group) => sum + group.items.length, 0);

  return (
    <MenuBarExtra.Section
      title={`${decorateTitle(title, preferences, "work")} (${issueCount} across ${groups.length} repo${groups.length === 1 ? "" : "s"})`}
    >
      {groups.map((group) => (
        <MenuBarExtra.Submenu
          key={group.key}
          title={decorateTitle(
            `${group.repoShortName} (${group.items.length})${group.pinned ? " ★" : ""}`,
            preferences,
            "repo",
          )}
          icon={
            group.pinned
              ? maybeIcon(Icon.Star, Color.Yellow, preferences)
              : maybeIcon(icon, tintColor, preferences)
          }
        >
          {group.items.slice(0, preferences.maxItemsPerRepo).map((issue) => (
            <MenuBarExtra.Item
              key={issue.url}
              title={decorateTitle(issue.title, preferences, "issue", issue)}
              subtitle={issueSubtitle(issue, preferences)}
              icon={maybeIcon(
                Icon.Circle,
                getAgeColor(issue.ageDays, preferences),
                preferences,
              )}
              onAction={() => open(issue.url)}
            />
          ))}
          {group.items.length > preferences.maxItemsPerRepo ? (
            <MenuBarExtra.Item
              title={`+${group.items.length - preferences.maxItemsPerRepo} more`}
              icon={maybeIcon(
                Icon.ArrowRight,
                Color.SecondaryText,
                preferences,
              )}
              onAction={() => open(repoIssuesUrl(group.repoName))}
            />
          ) : null}
          <MenuBarExtra.Item
            title="Open Repository Issues"
            icon={maybeIcon(Icon.ArrowRight, Color.SecondaryText, preferences)}
            onAction={() => open(repoIssuesUrl(group.repoName))}
          />
        </MenuBarExtra.Submenu>
      ))}
    </MenuBarExtra.Section>
  );
}

function PriorityWorkSections({
  groups,
  preferences,
}: {
  groups: IssueGroup[];
  preferences: Preferences;
}) {
  const pinnedWorkGroups = groups.filter(
    (group) => group.accountKey === "work" && group.pinned,
  );
  if (pinnedWorkGroups.length === 0) return null;

  return (
    <>
      {pinnedWorkGroups.map((group) => (
        <MenuBarExtra.Section
          key={`priority-${group.key}`}
          title={`${decorateTitle(group.repoShortName, preferences, "work")} (${group.items.length})`}
        >
          {group.items.slice(0, preferences.maxItemsPerRepo).map((issue) => (
            <MenuBarExtra.Item
              key={`priority-${issue.url}`}
              title={decorateTitle(issue.title, preferences, "issue", issue)}
              subtitle={issueSubtitle(issue, preferences)}
              icon={maybeIcon(
                Icon.Circle,
                getAgeColor(issue.ageDays, preferences),
                preferences,
              )}
              onAction={() => open(issue.url)}
            />
          ))}
          {group.items.length > preferences.maxItemsPerRepo ? (
            <MenuBarExtra.Item
              title={`+${group.items.length - preferences.maxItemsPerRepo} more in ${group.repoShortName}`}
              icon={maybeIcon(
                Icon.ArrowRight,
                Color.SecondaryText,
                preferences,
              )}
              onAction={() => open(repoIssuesUrl(group.repoName))}
            />
          ) : null}
          <MenuBarExtra.Item
            title={`Open ${group.repoShortName} in Browser`}
            subtitle="Focused repo view in GH Focus Browser"
            icon={maybeIcon(Icon.AppWindow, Color.SecondaryText, preferences)}
            onAction={() =>
              void openBrowserWithContext({
                scope: group.accountKey,
                repoName: group.repoName,
              })
            }
          />
          <MenuBarExtra.Item
            title={`Open ${group.repoShortName} Issues`}
            icon={maybeIcon(Icon.ArrowRight, Color.SecondaryText, preferences)}
            onAction={() => open(repoIssuesUrl(group.repoName))}
          />
        </MenuBarExtra.Section>
      ))}
    </>
  );
}

function PersonalCollapsedSection({
  groups,
  staleIssues,
  preferences,
}: {
  groups: IssueGroup[];
  staleIssues: IssueItem[];
  preferences: Preferences;
}) {
  const personalGroups = groups.filter(
    (group) => group.accountKey === "personal",
  );
  if (personalGroups.length === 0) return null;

  const personalIssueCount = personalGroups.reduce(
    (sum, group) => sum + group.items.length,
    0,
  );
  const personalStale = staleIssues.filter(
    (issue) => issue.accountKey === "personal",
  );

  return (
    <MenuBarExtra.Section
      title={`${preferences.personalLabel} (${personalIssueCount} across ${personalGroups.length} repo${personalGroups.length === 1 ? "" : "s"})`}
    >
      <MenuBarExtra.Submenu
        title={`Browse ${preferences.personalLabel}`}
        icon={maybeIcon(Icon.Person, Color.Green, preferences)}
      >
        {preferences.showNeedsAttention && personalStale.length > 0 ? (
          <MenuBarExtra.Submenu
            title={`Needs Attention (${personalStale.length})`}
            icon={maybeIcon(Icon.ExclamationMark, Color.Orange, preferences)}
          >
            {personalStale.slice(0, preferences.maxStaleItems).map((issue) => (
              <MenuBarExtra.Item
                key={`personal-stale-${issue.url}`}
                title={decorateTitle(issue.title, preferences, "issue", issue)}
                subtitle={issueSubtitle(issue, preferences, true)}
                icon={maybeIcon(
                  Icon.ExclamationMark,
                  getAgeColor(issue.ageDays, preferences),
                  preferences,
                )}
                onAction={() => open(issue.url)}
              />
            ))}
          </MenuBarExtra.Submenu>
        ) : null}

        {personalGroups.map((group) => (
          <MenuBarExtra.Submenu
            key={`personal-${group.key}`}
            title={decorateTitle(
              `${group.repoShortName} (${group.items.length})${group.pinned ? " ★" : ""}`,
              preferences,
              "repo",
            )}
            icon={
              group.pinned
                ? maybeIcon(Icon.Star, Color.Yellow, preferences)
                : maybeIcon(Icon.Person, Color.Green, preferences)
            }
          >
            {group.items.slice(0, preferences.maxItemsPerRepo).map((issue) => (
              <MenuBarExtra.Item
                key={issue.url}
                title={decorateTitle(issue.title, preferences, "issue", issue)}
                subtitle={issueSubtitle(issue, preferences)}
                icon={maybeIcon(
                  Icon.Circle,
                  getAgeColor(issue.ageDays, preferences),
                  preferences,
                )}
                onAction={() => open(issue.url)}
              />
            ))}
            {group.items.length > preferences.maxItemsPerRepo ? (
              <MenuBarExtra.Item
                title={`+${group.items.length - preferences.maxItemsPerRepo} more`}
                icon={maybeIcon(
                  Icon.ArrowRight,
                  Color.SecondaryText,
                  preferences,
                )}
                onAction={() => open(repoIssuesUrl(group.repoName))}
              />
            ) : null}
            <MenuBarExtra.Item
              title="Open Repository Issues"
              icon={maybeIcon(
                Icon.ArrowRight,
                Color.SecondaryText,
                preferences,
              )}
              onAction={() => open(repoIssuesUrl(group.repoName))}
            />
          </MenuBarExtra.Submenu>
        ))}
      </MenuBarExtra.Submenu>
    </MenuBarExtra.Section>
  );
}

export default function Command() {
  const preferences = getPreferences();
  const sections = buildSections(preferences);
  const {
    issues,
    groups,
    staleIssues,
    isLoading,
    savedAt,
    errorMessage,
    refresh,
  } = useGitHubFocus(preferences);

  const workSection = sections.find((section) => section.key === "work");
  const personalSection = sections.find(
    (section) => section.key === "personal",
  );
  const workGroups = groups.filter((group) => group.accountKey === "work");
  const pinnedWorkGroups = workGroups.filter((group) => group.pinned);
  const standardWorkGroups = workGroups.filter((group) => !group.pinned);
  const defaultWorkGroup = pinnedWorkGroups[0];
  const hasConfiguredSections = sections.length > 0;
  const workIssueCount = workGroups.reduce(
    (sum, group) => sum + group.items.length,
    0,
  );
  const workStale = staleIssues.filter((issue) => issue.accountKey === "work");

  return (
    <MenuBarExtra
      isLoading={isLoading}
      title={barTitle(issues, preferences)}
      icon={preferences.iconMode === "icons" ? Icon.List : undefined}
      tooltip={tooltipText(issues, preferences, savedAt, errorMessage)}
    >
      <MenuBarExtra.Section title="Overview">
        {!hasConfiguredSections ? (
          <MenuBarExtra.Item
            title="Finish Setup"
            subtitle="Set a GitHub owner and turn on the account sections you want"
            icon={maybeIcon(Icon.Rocket, Color.Blue, preferences)}
            onAction={() =>
              open("raycast://extensions/github-focus/github-focus-settings")
            }
          />
        ) : null}
        {defaultWorkGroup ? (
          <MenuBarExtra.Item
            title={`Open ${defaultWorkGroup.repoShortName} Workspace`}
            subtitle="Focused pinned work repo in GH Focus Browser"
            icon={maybeIcon(Icon.Star, Color.Yellow, preferences)}
            onAction={() =>
              void openBrowserWithContext({
                scope: "work",
                repoName: defaultWorkGroup.repoName,
              })
            }
          />
        ) : null}
        <MenuBarExtra.Item
          title="Open Full Browser"
          subtitle="Search, filter, and inspect all GH Focus issues"
          icon={maybeIcon(Icon.AppWindow, Color.SecondaryText, preferences)}
          onAction={() => void openBrowserWithContext()}
        />
        {workSection ? (
          <MenuBarExtra.Item
            title={workSection.label}
            subtitle={`${workIssueCount} issue${workIssueCount === 1 ? "" : "s"} across ${workGroups.length} repo${workGroups.length === 1 ? "" : "s"}`}
            icon={maybeIcon(Icon.Building, Color.Blue, preferences)}
            onAction={() => open(issueSearchUrl(workSection))}
          />
        ) : null}
        <MenuBarExtra.Item
          title="Needs Attention"
          subtitle={
            workSection
              ? workStale.length > 0
                ? `${workStale.length} ${workSection.label.toLowerCase()} issue${workStale.length === 1 ? "" : "s"} older than ${preferences.staleDays}d`
                : `No ${workSection.label.toLowerCase()} issues older than ${preferences.staleDays}d`
              : "Configure an account before tracking stale issues"
          }
          icon={maybeIcon(
            Icon.ExclamationMark,
            workSection && workStale.length > 0
              ? Color.Orange
              : Color.SecondaryText,
            preferences,
          )}
          onAction={() =>
            workSection
              ? void openBrowserWithContext({ scope: "stale" })
              : open("raycast://extensions/github-focus/github-focus-settings")
          }
        />
      </MenuBarExtra.Section>

      <PriorityWorkSections
        groups={pinnedWorkGroups}
        preferences={preferences}
      />

      {preferences.showNeedsAttention && workStale.length > 0 ? (
        <MenuBarExtra.Section
          title={`${decorateTitle(`Needs Attention / ${preferences.workLabel}`, preferences, "attention")} (${workStale.length} older than ${preferences.staleDays}d)`}
        >
          {workStale.slice(0, preferences.maxStaleItems).map((issue) => (
            <MenuBarExtra.Item
              key={`stale-work-${issue.url}`}
              title={decorateTitle(issue.title, preferences, "issue", issue)}
              subtitle={issueSubtitle(issue, preferences, true)}
              icon={maybeIcon(
                Icon.ExclamationMark,
                getAgeColor(issue.ageDays, preferences),
                preferences,
              )}
              onAction={() => open(issue.url)}
            />
          ))}
        </MenuBarExtra.Section>
      ) : null}

      {preferences.showWorkSection ? (
        <RepoSection
          title={
            pinnedWorkGroups.length > 0
              ? `Other ${preferences.workLabel} Repositories`
              : `${preferences.workLabel} Repositories`
          }
          icon={Icon.Building}
          tintColor={Color.Blue}
          groups={pinnedWorkGroups.length > 0 ? standardWorkGroups : workGroups}
          preferences={preferences}
        />
      ) : null}

      <MenuBarExtra.Section title="Open / Refresh">
        <MenuBarExtra.Item
          title="Open Settings Dashboard"
          subtitle="See every current setting in one place"
          icon={maybeIcon(Icon.Sidebar, Color.SecondaryText, preferences)}
          onAction={() =>
            open("raycast://extensions/github-focus/github-focus-settings")
          }
        />
        <MenuBarExtra.Item
          title="Open Shared Settings"
          subtitle="Accounts, Needs Attention, repo priority, and GitHub CLI path"
          icon={maybeIcon(Icon.Gear, Color.SecondaryText, preferences)}
          onAction={() => void openExtensionPreferences()}
        />
        <MenuBarExtra.Item
          title="Open Menu Bar Settings"
          subtitle="Title mode, visual style, and per-repo row limit"
          icon={maybeIcon(Icon.Gear, Color.SecondaryText, preferences)}
          onAction={() => void openCommandPreferences()}
        />
        {workSection ? (
          <MenuBarExtra.Item
            title={`Open ${workSection.label} Search in GitHub`}
            icon={maybeIcon(Icon.ArrowRight, Color.SecondaryText, preferences)}
            onAction={() => open(issueSearchUrl(workSection))}
          />
        ) : null}
        {personalSection ? (
          <MenuBarExtra.Item
            title={`Open ${personalSection.label} Search in GitHub`}
            icon={maybeIcon(Icon.ArrowRight, Color.SecondaryText, preferences)}
            onAction={() => open(issueSearchUrl(personalSection))}
          />
        ) : null}
        <MenuBarExtra.Item
          title="Open Full Browser"
          icon={maybeIcon(Icon.AppWindow, Color.SecondaryText, preferences)}
          onAction={() => void openBrowserWithContext()}
        />
        <MenuBarExtra.Item
          title="Open GitHub Inbox"
          icon={maybeIcon(Icon.ArrowRight, Color.SecondaryText, preferences)}
          onAction={() => open("https://github.com/issues")}
        />
        <MenuBarExtra.Item
          title="Refresh"
          icon={maybeIcon(
            Icon.ArrowClockwise,
            Color.SecondaryText,
            preferences,
          )}
          onAction={() => void refresh(true)}
        />
      </MenuBarExtra.Section>

      {preferences.showPersonalSection ? (
        <PersonalCollapsedSection
          groups={groups}
          staleIssues={staleIssues}
          preferences={preferences}
        />
      ) : null}
    </MenuBarExtra>
  );
}
