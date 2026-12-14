import { useRef, useState } from "react";
import { extractContract } from "./api";
import { Analysis } from "./Analysis";
import sample from "../../samples/sample_nda.txt?raw";
import type { ExtractResponse } from "./types";

type Status = "idle" | "loading" | "error" | "success";

const MIN_LENGTH = 50;

export default function LiveExtractor() {
  const [text, setText] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const [response, setResponse] = useState<ExtractResponse | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const canSubmit = text.trim().length >= MIN_LENGTH && status !== "loading";

  async function handleAnalyze() {
    if (!canSubmit) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setStatus("loading");
    setError(null);
    try {
      const result = await extractContract(text, controller.signal);
      setResponse(result);
      setStatus("success");
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setError(err instanceof Error ? err.message : "Something went wrong");
      setStatus("error");
    }
  }

  function handleFileUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setText(String(reader.result ?? ""));
    reader.readAsText(file);
    event.target.value = ""; // allow re-uploading the same file
  }

  return (
    <>
      <section className="panel input-panel">
        <div className="panel-header">
          <h2>Contract</h2>
          <span className="char-count">
            {text.length.toLocaleString()} chars
          </span>
        </div>

        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste contract text here, or upload a .txt file…"
          spellCheck={false}
        />

        <div className="actions">
          <button
            className="button secondary"
            onClick={() => fileInputRef.current?.click()}
          >
            Upload file
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,.md,text/plain"
            onChange={handleFileUpload}
            hidden
          />
          <button className="button secondary" onClick={() => setText(sample)}>
            Load sample NDA
          </button>
          <button
            className="button primary"
            onClick={handleAnalyze}
            disabled={!canSubmit}
          >
            {status === "loading" ? "Analyzing…" : "Analyze contract"}
          </button>
        </div>

        {text.trim().length > 0 && text.trim().length < MIN_LENGTH && (
          <p className="hint">
            Needs at least {MIN_LENGTH} characters to analyze.
          </p>
        )}
      </section>

      <Analysis response={status === "success" ? response : null}>
        {status === "idle" && (
          <EmptyState message="Results will appear here." />
        )}
        {status === "loading" && (
          <EmptyState message="Reading the contract…" spinning />
        )}
        {status === "error" && (
          <div className="error-box" role="alert">
            {error}
          </div>
        )}
      </Analysis>
    </>
  );
}

function EmptyState({
  message,
  spinning = false,
}: {
  message: string;
  spinning?: boolean;
}) {
  return (
    <div className="empty-state">
      {spinning && <div className="spinner" aria-hidden />}
      <p>{message}</p>
    </div>
  );
}
