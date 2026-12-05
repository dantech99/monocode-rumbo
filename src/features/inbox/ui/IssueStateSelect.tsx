import { useEffect, useState } from "react";
import { githubIssueAction, type InboxItem } from "../model/githubTasks";
import {
  linearSetIssueState,
  linearWorkflowStates,
  type LinearWorkflowState,
} from "../model/linear";

type Option = { value: string; label: string };

const GITHUB_OPTIONS: Option[] = [
  { value: "open", label: "Open" },
  { value: "closed", label: "Closed" },
];

/** Moves a Linear or GitHub issue to another state without leaving the app. */
export function IssueStateSelect({
  item,
  onChange,
}: {
  item: InboxItem;
  onChange?: (item: InboxItem) => void;
}) {
  const linear = item.provider === "linear";
  const [states, setStates] = useState<LinearWorkflowState[]>([]);
  const [saved, setSaved] = useState(item);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => setSaved(item), [item]);

  useEffect(() => {
    if (!linear || !item.teamId) return;
    let cancelled = false;
    void linearWorkflowStates(item.teamId)
      .then((next) => {
        if (!cancelled) setStates(next);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(String(err));
      });
    return () => {
      cancelled = true;
    };
  }, [linear, item.teamId]);

  const options = linear
    ? states.map((state) => ({ value: state.id, label: state.name }))
    : GITHUB_OPTIONS;
  const value = linear
    ? (states.find((state) => state.name === saved.state)?.id ?? "")
    : saved.state.toLowerCase();

  const change = async (next: string) => {
    setBusy(true);
    setError(null);
    try {
      const updated: InboxItem = linear
        ? { ...saved, ...(await linearSetIssueState(saved.id ?? "", next)) }
        : {
            ...saved,
            ...(await githubIssueAction(
              saved.projectPath,
              saved.repo,
              saved.number,
              next === "closed" ? "close" : "reopen",
            )),
          };
      setSaved(updated);
      onChange?.(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <select
        aria-label="Change issue state"
        value={value}
        disabled={busy || options.length === 0}
        onChange={(event) => void change(event.target.value)}
        className="h-7 max-w-40 rounded-md bg-content/10 px-1.5 text-[12px] text-content outline-none disabled:opacity-40"
      >
        {value === "" ? (
          <option value="" disabled>
            {saved.state}
          </option>
        ) : null}
        {options.map((option) => (
          <option
            key={option.value}
            value={option.value}
            style={{ background: "var(--color-background-base)" }}
          >
            {option.label}
          </option>
        ))}
      </select>
      {error ? (
        <p role="alert" className="w-full break-words text-[11px] text-rose-400">
          {error}
        </p>
      ) : null}
    </>
  );
}
