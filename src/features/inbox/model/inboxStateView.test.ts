import { describe, expect, it } from "vitest";
import type { InboxItem } from "./githubTasks";
import {
  applyInboxStateView,
  inboxStateOptions,
  INBOX_ALL_STATES,
} from "./inboxStateView";

const linear = (state: string, stateType: string) =>
  ({ provider: "linear", kind: "linear", state, stateType }) as InboxItem;

const items = [
  linear("Backlog", "backlog"),
  linear("In Progress", "started"),
  linear("Todo", "unstarted"),
];

describe("inbox state view", () => {
  it("keeps only the selected state", () => {
    expect(applyInboxStateView(items, "Todo")).toEqual([items[2]]);
  });

  it("orders every state by workflow", () => {
    expect(
      applyInboxStateView(items, INBOX_ALL_STATES).map((item) => item.state),
    ).toEqual(["In Progress", "Todo", "Backlog"]);
  });

  it("offers closed states even when none is loaded", () => {
    expect(inboxStateOptions(items, "linear", "Todo")).toEqual([
      "In Progress",
      "Todo",
      "Backlog",
      "Done",
      "Canceled",
    ]);
  });

  it("folds merged pull requests into Closed", () => {
    const merged = {
      provider: "github",
      kind: "pr",
      state: "merged",
      draft: false,
    } as InboxItem;
    expect(applyInboxStateView([merged], "Closed")).toEqual([merged]);
  });
});
