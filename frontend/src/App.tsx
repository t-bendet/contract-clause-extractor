import sample from "../../samples/sample_nda.txt?raw";
import { Analysis } from "./Analysis";
import LiveExtractor from "./LiveExtractor";
import savedResponse from "./generated/sample_nda.json";
import type { ExtractResponse } from "./types";

export default function App() {
  return (
    <div className="app">
      <header className="header">
        <h1>Contract Clause Extractor</h1>
        <p className="subtitle">
          {import.meta.env.DEV
            ? "Paste a contract or upload a text file to extract metadata and risk flags."
            : "Claude generated this analysis of a fictional NDA in advance. The risk flags quote excerpts. Read the full clauses for limits and exceptions."}
        </p>
      </header>

      <main className="layout">
        {import.meta.env.DEV ? <LiveExtractor /> : <Demo />}
      </main>
    </div>
  );
}

function Demo() {
  return (
    <>
      <section className="panel document-panel" aria-labelledby="sample-title">
        <div className="panel-header">
          <h2 id="sample-title">Sample NDA</h2>
        </div>
        <div className="contract-text" tabIndex={0}>
          {sample.trim().split(/\r?\n\r?\n/).map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      </section>
      <Analysis response={savedResponse as ExtractResponse} />
    </>
  );
}
