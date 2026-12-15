import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import catalog from "../../samples/index.json";
import { Analysis } from "./Analysis";
import LiveExtractor from "./LiveExtractor";
import type { ExtractResponse, RiskFlag } from "./types";

export default function App() {
  return (
    <div className="app">
      <header className="header">
        <h1>Contract Clause Extractor</h1>
        <p className="subtitle">
          {import.meta.env.DEV
            ? "Paste a contract or upload a text file to extract metadata and risk flags."
            : "Claude generated these analyses of fictional contracts in advance. Risk flags can overstate what a clause says. Check each quote against the full text."}
        </p>
      </header>

      <main className="layout">
        {import.meta.env.DEV ? <LiveExtractor /> : <Demo />}
      </main>
    </div>
  );
}

const documents = import.meta.glob<string>("../../samples/*.txt", {
  eager: true,
  query: "?raw",
  import: "default",
});
const analyses = import.meta.glob<ExtractResponse>("./generated/*.json", {
  eager: true,
  import: "default",
});

type SampleId = keyof typeof catalog;

function isSampleId(value: string): value is SampleId {
  return Object.prototype.hasOwnProperty.call(catalog, value);
}

function Demo() {
  const [id, setId] = useState<SampleId>("sample_nda");
  const sample = catalog[id];
  return (
    <>
      <div className="sample-picker">
        <label htmlFor="contract">Sample contract</label>
        <select
          id="contract"
          value={id}
          aria-describedby="description"
          onChange={(event) => {
            const value = event.target.value;
            if (isSampleId(value)) setId(value);
          }}
        >
          {Object.entries(catalog).map(([key, { name }]) => (
            <option key={key} value={key}>{name}</option>
          ))}
        </select>
        <span id="description" aria-live="polite">{sample.description}</span>
      </div>
      <Sample key={id} id={id} />
    </>
  );
}

function findPassage(source: string, quote: string) {
  if (!quote.trim()) return null;
  const pattern = quote.trim().split(/\s+/)
    .map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("\\s+");
  const search = new RegExp(pattern, "g");
  const match = search.exec(source);
  if (!match) return null;
  // Include overlapping occurrences when checking for ambiguity.
  search.lastIndex = match.index + 1;
  if (search.test(source)) return null;
  return { start: match.index, end: match.index + match[0].length };
}

function Sample({ id }: { id: SampleId }) {
  const sample = catalog[id];
  const document = documents[`../../samples/${id}.txt`];
  const response = analyses[`./generated/${id}.json`];

  const [selected, setSelected] = useState<RiskFlag | null>(null);
  const passage = selected && findPassage(document, selected.quote);
  const mark = useRef<HTMLElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  const selectedButton = useRef<HTMLButtonElement>(null);

  function showPassage(flag: RiskFlag) {
    flushSync(() => setSelected(flag));
    back.current?.focus({ preventScroll: true });
    mark.current?.scrollIntoView({ block: "center" });
  }

  return (
    <>
      <section className="panel document-panel" aria-labelledby="sample-title">
        <div className="panel-header">
          <h2 id="sample-title">{sample.name}</h2>
          {passage && (
            <button
              ref={back}
              className="button secondary back-to-flag"
              onClick={() => selectedButton.current?.focus()}
            >
              Back to flag
            </button>
          )}
        </div>
        <div className="contract-text" tabIndex={0}>
          {Array.from(document.matchAll(/[^\r\n]+(?:\r?\n[^\r\n]+)*/g), (match) => {
            const paragraph = match[0];
            const offset = match.index;
            if (!passage || passage.end <= offset || passage.start >= offset + paragraph.length) {
              return <p key={offset}>{paragraph}</p>;
            }
            const start = Math.max(0, passage.start - offset);
            const end = passage.end - offset;
            return (
              <p key={offset}>
                {paragraph.slice(0, start)}
                <mark ref={offset <= passage.start ? mark : null}>
                  {paragraph.slice(start, end)}
                </mark>
                {paragraph.slice(end)}
              </p>
            );
          })}
        </div>
      </section>
      <Analysis
        response={response}
        renderAction={(flag) => {
          const isSelected = selected === flag;
          return (
            <>
              <button
                className="button secondary passage-button"
                ref={isSelected ? selectedButton : null}
                aria-label={`Show in contract: ${flag.clause_type}`}
                aria-pressed={isSelected}
                onClick={() => showPassage(flag)}
              >
                Show in contract
              </button>
              {isSelected && <strong className="selected-flag">✓ Selected</strong>}
              {isSelected && !passage && (
                <p role="status">Could not locate a unique passage for this quote.</p>
              )}
            </>
          );
        }}
      >
        <p role="alert">No saved analysis for {sample.name}.</p>
      </Analysis>
    </>
  );
}
