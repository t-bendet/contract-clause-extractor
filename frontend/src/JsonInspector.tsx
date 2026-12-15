import { useState, type KeyboardEvent, type ReactNode } from "react";
import type { ExtractResponse } from "./types";

function navigate(event: KeyboardEvent<HTMLElement>) {
  const button = event.target;
  if (!(button instanceof HTMLButtonElement) || !["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight"].includes(event.key)) return;
  event.preventDefault();
  const expanded = button.getAttribute("aria-expanded") === "true";
  const branch = button.closest(".json-branch");
  const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>(".json-toggle"));
  const index = buttons.indexOf(button);
  switch (event.key) {
    case "ArrowDown":
      buttons[index + 1]?.focus();
      break;
    case "ArrowUp":
      buttons[index - 1]?.focus();
      break;
    case "ArrowRight":
      if (!expanded) button.click();
      else branch?.querySelector<HTMLButtonElement>(":scope .json-branch .json-toggle")?.focus();
      break;
    case "ArrowLeft":
      if (expanded) button.click();
      else {
        const parent = branch?.parentElement?.closest(".json-branch");
        parent?.querySelector<HTMLButtonElement>(".json-toggle")?.focus();
      }
      break;
  }
}

export function JsonInspector({ response, visible, onToggle }: {
  response: ExtractResponse;
  visible: boolean;
  onToggle: () => void;
}) {
  const [message, setMessage] = useState("");
  const [folds, setFolds] = useState<Record<string, boolean>>({});

  function toggleView() {
    setMessage("");
    setFolds({});
    onToggle();
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(JSON.stringify(response, null, 2));
      setMessage("Copied JSON.");
    } catch {
      setFolds({});
      setMessage("Clipboard unavailable. Select the JSON below and copy it manually.");
    }
  }

  function renderValue(value: unknown, path: string, indent: string, key?: string): ReactNode {
    const prefix = key === undefined ? null : <span className="json-key">{JSON.stringify(key)}: </span>;
    if (value === null || typeof value !== "object") {
      return (
        <span className="json-line">
          {prefix}<span className={typeof value === "string" ? "json-string" : "json-literal"}>{JSON.stringify(value)}</span>
        </span>
      );
    }

    const array = Array.isArray(value);
    const [open, close] = array ? ["[", "]"] : ["{", "}"];
    const entries = Object.entries(value);
    const count = entries.length;
    const expanded = folds[path] ?? folds["*"] ?? true;
    const label = array ? `${path}, ${count} ${count === 1 ? "item" : "items"}` : path;
    const nextIndent = indent + "  ";
    return (
      <span className="json-branch">
        <span className="json-line">
          {count > 0 && (
            <button
              className="json-toggle"
              aria-label={label}
              aria-expanded={expanded}
              onClick={() => setFolds({ ...folds, [path]: !expanded })}
            />
          )}
          {prefix}{open}
          {count > 0 && !expanded && "…"}
          {(!count || !expanded) && close}
          {array && <span aria-hidden="true" className="json-count" data-count={count} />}
        </span>
        {expanded && count > 0 && (
          <>
            {entries.map(([name, child], index) => (
              <span key={name}>
                {"\n" + nextIndent}
                {renderValue(child, array ? `${path}[${name}]` : name, nextIndent, array ? undefined : name)}
                {index < count - 1 && ","}
              </span>
            ))}
            {"\n" + indent + close}
          </>
        )}
      </span>
    );
  }

  return (
    <>
      <div className="view-actions">
        <button className="button secondary" onClick={toggleView}>
          {visible ? "View analysis" : "View JSON"}
        </button>
        {visible && (
          <>
            <button className="button secondary" onClick={copy}>Copy JSON</button>
            <button className="button secondary" onClick={() => setFolds({})}>Expand all</button>
            <button className="button secondary" onClick={() => setFolds({ "*": false })}>Collapse all</button>
            <span role="status">{message}</span>
          </>
        )}
      </div>
      {visible && (
        <pre className="json-response"><code onKeyDown={navigate}>{renderValue(response, "Response", "")}</code></pre>
      )}
    </>
  );
}
