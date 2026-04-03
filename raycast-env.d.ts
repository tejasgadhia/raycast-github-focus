/// <reference types="@raycast/api">

/* 🚧 🚧 🚧
 * This file is auto-generated from the extension's manifest.
 * Do not modify manually. Instead, update the `package.json` file.
 * 🚧 🚧 🚧 */

/* eslint-disable @typescript-eslint/ban-types */

type ExtensionPreferences = {
  /** Work account GitHub owner - GitHub org or user to pull into this account. Examples: acme-inc, octocat. */
  "workOwner": string,
  /** Work account label - Short name shown for the Work account in both commands. */
  "workLabel": string,
  /** Why a work issue should appear - Pick the GitHub relationship that decides which work issues are included. */
  "workMode": "assignee" | "author" | "involves" | "mentions" | "commenter" | "all",
  /** Work GitHub user for that rule - Usually @me. Only change this if the Work account should track someone else. */
  "workUser": string,
  /** Show the Work account - Turn this on after you set a GitHub owner for this account. */
  "showWorkSection": boolean,
  /** Personal account GitHub owner - GitHub org or user to pull into this account. Examples: acme-labs, octocat. */
  "personalOwner": string,
  /** Personal account label - Short name shown for the Personal account in both commands. */
  "personalLabel": string,
  /** Why a personal issue should appear - Pick the GitHub relationship that decides which personal issues are included. */
  "personalMode": "author" | "assignee" | "involves" | "mentions" | "commenter" | "all",
  /** Personal GitHub user for that rule - Usually @me. Only change this if the Personal account should track someone else. */
  "personalUser": string,
  /** Show the Personal account - Turn this on after you set a GitHub owner for this account. */
  "showPersonalSection": boolean,
  /** Show Needs Attention - Shows stale issues before the account sections. */
  "showNeedsAttention": boolean,
  /** Split Needs Attention by account - Makes the attention section easier to scan when both accounts are enabled. */
  "splitNeedsAttentionByAccount": boolean,
  /** When an issue becomes stale - Issues older than this are treated as Needs Attention. */
  "staleDays": "1" | "3" | "5" | "7" | "10" | "14" | "21" | "30",
  /** Needs Attention issues to show - Limits how many stale issues the menu bar shows before linking out. */
  "maxStaleItems": "3" | "5" | "8" | "10" | "15" | "20",
  /** How repos should be ordered - Pinned repos always stay first. This controls the order after that. */
  "repoSortMode": "pinned-count-recent" | "pinned-recent" | "pinned-name" | "recent" | "name",
  /** Pinned repos that stay at the top - Comma or newline separated owner/repo or repo names. Pinned repos sort first in both commands. */
  "pinRepos"?: string,
  /** Repos to hide everywhere - Comma or newline separated owner/repo or repo names. Hidden repos disappear from both commands. */
  "hideRepos"?: string,
  /** Explicit path to the GitHub CLI - Only use this if Raycast cannot find gh automatically. Example: /opt/homebrew/bin/gh. */
  "ghPath"?: string
}

/** Preferences accessible in all the extension's commands */
declare type Preferences = ExtensionPreferences

declare namespace Preferences {
  /** Preferences accessible in the `github-focus` command */
  export type GithubFocus = ExtensionPreferences & {
  /** What the menu bar title should show - Choose the short count format shown in the actual menu bar. */
  "menuBarTitleMode": "split" | "labeled" | "total" | "stale" | "work" | "personal",
  /** How visual the menu bar should be - Pick between Raycast icons, emoji labels, or plain text titles. */
  "iconMode": "icons" | "emoji" | "minimal",
  /** Issue rows to show per repo menu - Limits how many issue rows each repo submenu shows before an Open Repository Issues link. */
  "maxItemsPerRepo": "3" | "5" | "8" | "10"
}
  /** Preferences accessible in the `github-focus-browser` command */
  export type GithubFocusBrowser = ExtensionPreferences & {
  /** Scope to open first in the browser - Choose which issue slice the browser command should show on launch. Menu actions can still open the browser focused on a pinned repo. */
  "browserDefaultScope": "work" | "stale" | "all" | "pinned" | "personal",
  /** Show issue ages - Makes it obvious how old each issue is in the menu and browser. */
  "showAges": boolean,
  /** Show why each issue matched - Helps explain why an issue was included in the current account feed. */
  "showReasonInSubtitle": boolean
}
  /** Preferences accessible in the `github-focus-settings` command */
  export type GithubFocusSettings = ExtensionPreferences & {}
}

declare namespace Arguments {
  /** Arguments passed to the `github-focus` command */
  export type GithubFocus = {}
  /** Arguments passed to the `github-focus-browser` command */
  export type GithubFocusBrowser = {}
  /** Arguments passed to the `github-focus-settings` command */
  export type GithubFocusSettings = {}
}

