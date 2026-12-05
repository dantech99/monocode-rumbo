// @vitest-environment happy-dom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it, vi } from "vitest";
import type { InboxItem } from "../model/githubTasks";

const { setState } = vi.hoisted(() => ({
  setState: vi.fn(async () => ({ state: "Done", stateType: "completed" })),
}));

vi.mock("../model/linear", () => ({
  linearSetIssueState: setState,
  linearWorkflowStates: async () => [
    { id: "s1", name: "Todo", type: "unstarted" },
    { id: "s2", name: "Done", type: "completed" },
  ],
}));
vi.mock("../model/githubTasks", () => ({ githubIssueAction: vi.fn() }));

import { IssueStateSelect } from "./IssueStateSelect";

describe("IssueStateSelect", () => {
  it("moves a Linear issue and reports the new state", async () => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    const onChange = vi.fn();
    const container = document.createElement("div");
    const root = createRoot(container);
    const item = {
      provider: "linear",
      id: "issue-1",
      teamId: "team-1",
      state: "Todo",
    } as InboxItem;
    await act(async () =>
      root.render(createElement(IssueStateSelect, { item, onChange })),
    );
    const select = container.querySelector("select")!;
    expect(select.value).toBe("s1");

    await act(async () => {
      select.value = "s2";
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });

    expect(setState).toHaveBeenCalledWith("issue-1", "s2");
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ state: "Done", stateType: "completed" }),
    );
    act(() => root.unmount());
  });
});
