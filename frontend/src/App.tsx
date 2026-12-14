import { useState } from "react";
import catalog from "../../samples/index.json";
import { Analysis } from "./Analysis";
import LiveExtractor from "./LiveExtractor";
import type { ExtractResponse } from "./types";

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
  const document = documents[`../../samples/${id}.txt`];
  const response = analyses[`./generated/${id}.json`];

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
      <section className="panel document-panel" aria-labelledby="sample-title">
        <div className="panel-header">
          <h2 id="sample-title">{sample.name}</h2>
        </div>
        <div key={id} className="contract-text" tabIndex={0}>
          {document.trim().split(/\r?\n\r?\n/).map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      </section>
      <Analysis response={response}>
        <p role="alert">No saved analysis for {sample.name}.</p>
      </Analysis>
    </>
  );
}
