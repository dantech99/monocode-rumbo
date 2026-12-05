import { inboxItemStatus, type InboxItem } from "./githubTasks";
import type { InboxSource } from "./inboxFilters";

/** The state dropdown value that shows every state, grouped. */
export const INBOX_ALL_STATES = "all";

export type InboxStateViews = Record<InboxSource, string>;

export const DEFAULT_INBOX_STATE_VIEWS: InboxStateViews = {
  github: "Open",
  linear: "Todo",
};

const STORAGE_KEY = "monocode.inboxStateView";

/** Offered even before any loaded issue is in them. */
const BASE_STATES: Record<InboxSource, string[]> = {
  github: ["Open", "Closed"],
  linear: ["Todo", "Done", "Canceled"],
};

const LINEAR_TYPE_ORDER = [
  "triage",
  "started",
  "unstarted",
  "backlog",
  "completed",
  "canceled",
];

/** Linear keeps its workflow state names; GitHub folds into open and closed. */
export function inboxStateName(item: InboxItem): string {
  if (item.provider === "linear") return item.state;
  const status = inboxItemStatus(item);
  return status === "Closed" || status === "Merged" ? "Closed" : "Open";
}

function stateRank(item: InboxItem): number {
  if (item.provider !== "linear") {
    return inboxStateName(item) === "Open" ? 0 : 1;
  }
  const rank = LINEAR_TYPE_ORDER.indexOf(item.stateType?.toLowerCase() ?? "");
  return rank === -1 ? LINEAR_TYPE_ORDER.length : rank;
}

export function inboxStateOptions(
  items: readonly InboxItem[],
  source: InboxSource,
  selected: string,
): string[] {
  const ranks = new Map<string, number>();
  for (const item of items) {
    if (item.provider === source) {
      ranks.set(inboxStateName(item), stateRank(item));
    }
  }
  const loaded = [...ranks.keys()].sort(
    (a, b) => ranks.get(a)! - ranks.get(b)! || a.localeCompare(b),
  );
  const names = new Set([...loaded, ...BASE_STATES[source]]);
  if (selected !== INBOX_ALL_STATES) names.add(selected);
  return [...names];
}

/** One state keeps the incoming order; "all" sorts by workflow so it can be sectioned. */
export function applyInboxStateView(
  items: readonly InboxItem[],
  selected: string,
): InboxItem[] {
  if (selected !== INBOX_ALL_STATES) {
    return items.filter((item) => inboxStateName(item) === selected);
  }
  return [...items].sort(
    (a, b) =>
      stateRank(a) - stateRank(b) ||
      inboxStateName(a).localeCompare(inboxStateName(b)),
  );
}

export function loadInboxStateViews(): InboxStateViews {
  try {
    const parsed = JSON.parse(
      localStorage.getItem(STORAGE_KEY) ?? "{}",
    ) as Partial<InboxStateViews>;
    return {
      github: parsed.github || DEFAULT_INBOX_STATE_VIEWS.github,
      linear: parsed.linear || DEFAULT_INBOX_STATE_VIEWS.linear,
    };
  } catch {
    return DEFAULT_INBOX_STATE_VIEWS;
  }
}

export function saveInboxStateViews(views: InboxStateViews) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(views));
  } catch {
    // private mode / quota
  }
}
